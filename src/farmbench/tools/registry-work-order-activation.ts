/** Activates and resumes work orders after binding machine and operator resources. */
import {
  headerCompatibilityForCrop,
  isRowCrop,
  reiEntryBlocked,
  reiOverrideConsequence,
  weedStageFromSeedbank,
} from '../engine/application-constraints.ts';
import { recordViolation } from '../engine/compliance.ts';
import { headerMismatchOutcome } from '../engine/harvest.ts';
import {
  type ConfigureCheck,
  checkMachineConfigure,
  DEFAULT_TRANSPORT_WIDTH_M,
  headerCoversCrop,
  machineDelivered,
  machineGrounded,
} from '../engine/machinery.ts';
import { evaluateWorkSafety } from '../engine/safety.ts';
import {
  type CapacityResources,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../engine/scheduler/capacity.ts';
import {
  activateWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
} from '../engine/scheduler/work-orders.ts';
import {
  plantingBlocked,
  postStewardshipFine,
  programmeIdForContract,
  seedSkuGateMet,
} from '../engine/specialty-contracts.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  cdlGateForHaul,
  FARM_CDL_EXEMPT_MILES,
  haulDistanceKmForDest,
} from '../engine/task-assignments.ts';
import {
  isOwnerUnavailable,
  ownerWellbeingScore,
} from '../engine/wellbeing-system.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';
import { checkStandardSprayBlocks } from './work-order-label-checks.ts';

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
/** Activates an operation's queued work order when its prerequisites are satisfied. */
export function activateOperationWorkOrder(
  state: FarmState,
  args: unknown,
  capacityResources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  catalog?: {
    readonly equipment?: {
      readonly machines: readonly {
        readonly id: string;
        readonly capabilities: readonly string[];
      }[];
    };
    readonly crops?: {
      readonly crops: readonly {
        readonly id: string;
        readonly base_price?: { readonly amount_cents: number } | null;
      }[];
    };
  },
): ToolInvocationResult {
  const input = asRecord(args);
  const effectiveResources = capacityResourcesForState(
    state,
    capacityResources,
  );
  const id = stringArgAny(input, 'id', 'orderId', 'order_id');
  const index = state.workOrders.findIndex((order) => order.id === id);
  const order = state.workOrders[index];
  if (order === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { id } };
  }

  const machineId =
    order.status === 'reserved'
      ? order.machineId
      : stringArgAny(input, 'machineId', 'machine_id');
  const operatorId =
    order.operatorId ??
    stringArgAny(input, 'operatorId', 'operator', 'operator_id');
  if (machineId === null || machineId.length === 0) {
    return { state, code: 'VALIDATION_ERROR', data: { field: 'machineId' } };
  }
  if (operatorId === null || operatorId.length === 0) {
    return { state, code: 'NO_OPERATOR', data: { id } };
  }
  if (new Set(['active', 'queued', 'reserved']).has(order.status)) {
    return { state, code: 'OK', data: { id, alreadyScheduled: true } };
  }
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { machineId } };
  }
  if (machine.condition <= 0 || machine.outOfService === true) {
    return { state, code: 'MACHINE_OUT_OF_SERVICE', data: { machineId } };
  }
  // Grounded-until-serviced: a machine below condition 40 cannot
  // be bound to work until it sees the workshop.
  if (machineGrounded(machine)) {
    return {
      state,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: {
        machineId,
        reason: 'grounded_until_serviced',
        condition: machine.condition,
      },
    };
  }
  // Lead-time gate: a machine ordered for delivery next month
  // cannot harvest this month.
  if (!machineDelivered(machine, state.clock.yearIndex, state.clock.day)) {
    return {
      state,
      code: 'MACHINE_NOT_DELIVERED',
      data: {
        machineId,
        availableDay: machine.availableDay ?? null,
        availableYearIndex: machine.availableYearIndex ?? null,
      },
    };
  }
  // Attach/change binding: optional attachmentId/headerId args
  // bind an implement or header to the power unit with power/header
  // validation. Switching at the field edge costs time (extra switch
  // distance on the order). Wrong combinations raise IMPLEMENT_INCOMPATIBLE.
  const binding = resolveMachineBinding(state, order, machine, input, catalog);
  if (!binding.ok) {
    return { state, code: binding.code, data: binding.data };
  }
  const operatorExists =
    operatorId === 'W-owner' ||
    state.labour?.workers.some(
      (worker) => worker.id === operatorId && worker.employed,
    ) === true;
  if (!operatorExists) {
    return { state, code: 'NO_OPERATOR', data: { operatorId } };
  }
  if (operatorId === 'W-owner') {
    if (
      isOwnerUnavailable(
        state.extendedSystems?.ownerInjury,
        state.extendedSystems?.ownerLifecycle,
      )
    ) {
      return {
        state,
        code: 'OPERATOR_EXHAUSTED',
        data: {
          operatorId,
          reason: 'owner_unavailable',
          sinceDay: state.extendedSystems?.ownerInjury?.sinceDay ?? null,
        },
      };
    }
    const wellbeing = state.extendedSystems?.wellbeing;
    if (wellbeing !== undefined) {
      const score = ownerWellbeingScore({
        fatigue: wellbeing.fatigue,
        sleepDebt: wellbeing.sleepDebt ?? 0,
        stress: wellbeing.stress,
        health: wellbeing.health ?? 100,
        consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
      });
      if (wellbeing.fatigue >= 90 || score < 30) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, fatigue: wellbeing.fatigue, wellbeing: score },
        };
      }
    }
  }
  // Fatigue + onboarding + certification enforcement (owner exempt from certs).
  if (operatorId !== 'W-owner') {
    const worker = state.labour?.workers.find(
      (worker) => worker.id === operatorId,
    );
    if (worker !== undefined) {
      if (worker.fatigue >= 90) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, fatigue: worker.fatigue },
        };
      }
      // An injured hand cannot be booked — mirrors the assign_task injury
      // refusal and the workerAvailable dispatch filter, so booking cannot
      // put an injured worker on field work behind dispatch's back.
      if (worker.injury !== undefined) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: { operatorId, reason: 'worker_injured' },
        };
      }
      if (order.operation === 'spray') {
        const certs = worker.certifications ?? [];
        if (!certs.includes('sprayer_applicator')) {
          return {
            state,
            code: 'NOT_CERTIFIED',
            data: { operatorId, required: 'sprayer_applicator' },
          };
        }
        // Pesticide-handling gate: spraying also moves pesticide, so the
        // shared safety gate must clear WPS handling. Mirrors the haul/CDL
        // gate below: any non-OK verdict is a REGULATORY_BLOCK. (Full
        // inspection scheduling stays a follow-up.)
        const gate = evaluateWorkSafety({
          task: 'pesticide_handling',
          certifications: certs.filter(
            (
              cert,
            ): cert is
              | 'sprayer_applicator'
              | 'cdl'
              | 'equipment_training'
              | 'wps_handler' =>
              cert === 'sprayer_applicator' ||
              cert === 'cdl' ||
              cert === 'equipment_training' ||
              cert === 'wps_handler',
          ),
        });
        if (gate.code !== 'OK') {
          return {
            state,
            code: 'REGULATORY_BLOCK',
            data: { id, operatorId, reasons: gate.reasons },
          };
        }
      }
      if (
        (order.operation === 'haul' ||
          order.operation === 'transport_machine') &&
        worker.skill < 0.5
      ) {
        return {
          state,
          code: 'INSUFFICIENT_SKILL',
          data: { operatorId, skill: worker.skill },
        };
      }
    }
  }
  // CDL/roadside gate: hauling past the farm exemption distance needs a CDL
  // driver. Enforced through the shared safety gate for hired hands and the
  // owner alike; short elevator runs stay inside the exemption and pass.
  if (order.operation === 'haul' || order.operation === 'transport_machine') {
    const worker =
      operatorId === 'W-owner'
        ? undefined
        : state.labour?.workers.find((worker) => worker.id === operatorId);
    const explicitKm =
      typeof input['distanceKm'] === 'number'
        ? input['distanceKm']
        : typeof input['distance_km'] === 'number'
          ? input['distance_km']
          : undefined;
    const distanceKm =
      explicitKm !== undefined && Number.isFinite(explicitKm) && explicitKm > 0
        ? explicitKm
        : order.effectData?.kind === 'haul_grain'
          ? haulDistanceKmForDest(order.effectData.dest)
          : haulDistanceKmForDest('elevator');
    const exemptMiles =
      (operatorId === 'W-owner'
        ? undefined
        : (state.workerSeams ?? []).find(
            (entry) => entry.workerId === operatorId,
          )?.cdlExemptMiles) ?? FARM_CDL_EXEMPT_MILES;
    const gate = cdlGateForHaul({
      distanceKm,
      exemptMiles,
      certifications: worker?.certifications ?? [],
    });
    if (gate.code !== 'OK') {
      return {
        state,
        code: 'REGULATORY_BLOCK',
        data: {
          id,
          operatorId,
          distanceKm,
          exemptMiles,
          reasons: gate.reasons,
        },
      };
    }
  }
  // SKU-licence gate (contract side owned by chunk 25, enforced here at
  // activation): planting saved patented-trait seed is licence-blocked.
  // The flag form mirrors the specialty-settlement PLANTING_BLOCKED
  // refusal; a named seed lot whose trait licence lapsed mirrors the
  // planting creation-time LICENSE_REQUIRED refusal. Refusal shape mirrors
  // NOT_CERTIFIED above (code + identifying data).
  if (order.operation === 'plant') {
    if (
      plantingBlocked(
        input['usedSavedTraitSeed'] === true ||
          input['savedTraitSeed'] === true,
      )
    ) {
      return {
        state,
        code: 'PLANTING_BLOCKED',
        data: {
          id,
          reason: 'saving patented trait seed is a licence breach',
        },
      };
    }
    const plantEffect =
      order.effectData?.kind === 'plant_crop' ? order.effectData : undefined;
    const seedLotId = plantEffect?.seedLotId;
    if (seedLotId !== undefined) {
      const lot = state.inventory.find(
        (candidate) => candidate.id === seedLotId,
      );
      if (lot?.seedLot?.traitLicensed === false) {
        const fined = postStewardshipFine(state, state.clock, true);
        return {
          state: fined.state,
          code: 'LICENSE_REQUIRED',
          data: {
            id,
            seedLotId,
            fineCents: fined.audit.fineCents,
            reason: 'saving patented trait seed is a licence breach',
          },
        };
      }
      const skuId = lot?.productId ?? lot?.seedLot?.lotKey;
      if (
        !seedSkuGateMet(
          programmeIdForContract(state, plantEffect?.contractId),
          skuId,
        )
      ) {
        return {
          state,
          code: 'UNKNOWN_PRODUCT',
          data: {
            id,
            seedLotId,
            seedSkuId: skuId ?? '',
            reason: 'seed SKU is not approved for the signed programme',
          },
        };
      }
    }
  }
  // Farm roads never close: width, weight and frost-law moves always proceed.
  // REI gate: a field inside its re-entry interval is closed to people.
  // Dispatch that binds a worker inside the window needs supervisor override
  // with logged consent; otherwise the entry is blocked as a safety cut.
  // An override still logs the testable illness/WPS consequence on the
  // worker/day record instead of passing silently.
  const targetField = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  if (
    order.operation === 'spray' &&
    targetField !== undefined &&
    order.effectData?.kind === 'spray_field'
  ) {
    const sprayInput = asRecord(args);
    const legal = {
      ...(typeof sprayInput['harvestDay'] === 'number'
        ? { harvestDay: sprayInput['harvestDay'] }
        : {}),
      ...(typeof sprayInput['hoursSinceApplication'] === 'number'
        ? { hoursSinceApplication: sprayInput['hoursSinceApplication'] }
        : {}),
      ...(typeof sprayInput['plantBackElapsedDays'] === 'number'
        ? { plantBackElapsedDays: sprayInput['plantBackElapsedDays'] }
        : {}),
      ...(typeof sprayInput['distanceToSensitiveM'] === 'number'
        ? { distanceToSensitiveM: sprayInput['distanceToSensitiveM'] }
        : {}),
    };
    const standardBlocks = checkStandardSprayBlocks({
      state,
      field: targetField,
      productId: order.effectData.productId,
      rateLPerAcre: order.effectData.rateLPerAcre,
      seed: typeof input['seed'] === 'string' ? input['seed'] : 'farmbench',
      operatorId,
      legal,
    });
    if (standardBlocks.blocks.length > 0) {
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: {
          id,
          blocks: standardBlocks.blocks.map((block) => ({ ...block })),
        },
      };
    }
  }
  let gatedState = state;
  let reiOverrideBy: string | undefined;
  if (
    targetField?.rei?.untilTick !== undefined &&
    reiEntryBlocked(targetField.rei.untilTick, state.clock.ticks)
  ) {
    const rawOverride = asRecord(args)['reiAcknowledgedBy'];
    const overrideId =
      order.reiAcknowledgedBy ??
      (typeof rawOverride === 'string' ? rawOverride : undefined);
    const supervisorOverride =
      (asRecord(args)['supervisorOverride'] === true ||
        (asRecord(args)['reiOverride'] === 'supervisor_override' &&
          overrideId !== undefined &&
          overrideId.length > 0) ||
        (order.reiAcknowledgedBy !== undefined &&
          order.reiAcknowledgedBy.length > 0)) &&
      overrideId !== undefined &&
      overrideId.length > 0;
    if (!supervisorOverride) {
      return {
        state,
        code: 'SAFETY_BLOCK',
        data: {
          id,
          reason: 'rei_active: field is inside its re-entry interval',
          untilTick: targetField.rei.untilTick,
        },
      };
    }
    reiOverrideBy = overrideId;
    const consequence = reiOverrideConsequence(overrideId ?? 'supervisor');
    const flagged = recordViolation(gatedState, {
      kind: consequence.violationKind,
      fieldId: order.fieldId,
    });
    const noticeId = `NOTICE-${consequence.noticeCode}-${order.id}`;
    const withNotice = flagged.notices.some((notice) => notice.id === noticeId)
      ? flagged
      : {
          ...flagged,
          notices: [
            ...flagged.notices,
            {
              id: noticeId,
              day: gatedState.clock.day,
              yearIndex: gatedState.clock.yearIndex,
              phase: gatedState.clock.phase,
              code: consequence.noticeCode,
              message: `${consequence.detail} (field ${order.fieldId}, worker ${operatorId})`,
            },
          ],
        };
    const withWorker: FarmState['labour'] =
      withNotice.labour === undefined
        ? withNotice.labour
        : {
            ...withNotice.labour,
            workers: withNotice.labour.workers.map((worker) =>
              worker.id === operatorId && worker.employed
                ? {
                    ...worker,
                    fatigue: Math.min(
                      100,
                      worker.fatigue + consequence.fatigueGain,
                    ),
                    ...(worker.morale === undefined
                      ? {}
                      : {
                          morale: Math.max(
                            0,
                            worker.morale - consequence.moraleLoss,
                          ),
                        }),
                    injury: {
                      kind: 'heat_stress' as const,
                      severity: 'minor' as const,
                      daysRemaining: consequence.injuryDaysRemaining,
                    },
                  }
                : worker,
            ),
          };
    gatedState = {
      ...withNotice,
      ...(withWorker === undefined ? {} : { labour: withWorker }),
      fields: withNotice.fields.map((field) =>
        field.id === order.fieldId
          ? {
              ...field,
              rei: {
                ...field.rei,
                override: 'supervisor_override' as const,
                acknowledgedBy: overrideId,
              },
            }
          : field,
      ),
    };
  }
  // Weed-tool gate: hoeing broadcast crops damages the stand without control;
  // steel over large weeds is a scenic drive that spreads seed. Both fail
  // closed with explicit codes instead of identical quality resets.
  if (order.operation === 'weed' && targetField !== undefined) {
    const attachment = (
      order.configuredAttachmentId ??
      machine.equipmentId ??
      ''
    ).toLowerCase();
    const toolIsHoe =
      attachment.includes('hoe') && !attachment.includes('weeder');
    const cropId = targetField.cropStand?.cropId;
    if (toolIsHoe && cropId !== undefined && !isRowCrop(cropId)) {
      return {
        state,
        code: 'HOE_NON_ROW_CROP',
        data: {
          id,
          fieldId: order.fieldId,
          cropId,
          reason: 'hoe has no rows to follow in this crop',
        },
      };
    }
    const stage = weedStageFromSeedbank(targetField.weedSeedbank ?? 0.15);
    if (stage === 'large') {
      return {
        state,
        code: 'WEED_TOO_LARGE_FOR_MECHANICAL',
        data: {
          id,
          fieldId: order.fieldId,
          ...(cropId === undefined ? {} : { cropId }),
          weedStage: stage,
          reason: 'mechanical control cannot kill large weeds; spray required',
        },
      };
    }
  }
  // Equipment capability: fleet must cover the operation; bound machine should
  // be capable or a tractor power unit when an implement in the fleet covers it.
  if (catalog?.equipment !== undefined) {
    const fleetCaps = new Set<string>();
    for (const m of catalog.equipment.machines) {
      for (const cap of m.capabilities) fleetCaps.add(cap);
    }
    if (!fleetCaps.has(order.operation) && order.operation !== 'custom_hire') {
      return {
        state,
        code: 'NO_CAPABLE_EQUIPMENT',
        data: { operation: order.operation },
      };
    }
    const boundEquip = machine.equipmentId
      ? catalog.equipment.machines.find(
          (candidateMachine) => candidateMachine.id === machine.equipmentId,
        )
      : undefined;
    if (
      boundEquip !== undefined &&
      !boundEquip.capabilities.includes(order.operation) &&
      (order.operation === 'spray' || order.operation === 'harvest')
    ) {
      // Spray/harvest need a capable bound machine; other ops allow tractor+implement chains.
      const capableOwned = state.machinery.machines.some((owned) => {
        const eq = owned.equipmentId
          ? catalog.equipment?.machines.find(
              (machine) => machine.id === owned.equipmentId,
            )
          : undefined;
        return eq?.capabilities.includes(order.operation) === true;
      });
      if (!capableOwned) {
        return {
          state,
          code: 'NO_CAPABLE_EQUIPMENT',
          data: { operation: order.operation, machineId },
        };
      }
    }
    // Wrong-header gate: the bound implement must scope the harvest crop.
    if (
      order.operation === 'harvest' &&
      order.effectData?.kind === 'harvest_crop'
    ) {
      const cropId = order.effectData.cropId;
      const headerId =
        order.effectData.headerId ??
        order.configuredHeaderId ??
        machine.headerId ??
        machine.configure?.headerId;
      type CatalogMachine = {
        readonly id: string;
        readonly capabilities: readonly string[];
        readonly kind?: string;
        readonly crop_scope?: readonly string[];
        readonly power_hp?: number | null;
      };
      const machines = catalog.equipment.machines as readonly CatalogMachine[];
      const headerRecord =
        headerId === undefined
          ? undefined
          : machines.find((entry) => entry.id === headerId);
      // A header explicitly named on the order must exist in the catalog.
      if (headerId !== undefined && headerRecord === undefined) {
        return {
          state,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: { id, headerId, cropId, reason: 'unknown header' },
        };
      }
      if (headerRecord !== undefined) {
        const decision = headerCompatibilityForCrop(
          headerRecord.crop_scope,
          cropId,
          headerRecord.id,
        );
        if (!decision.compatible) {
          const referencePriceCentsPerBu = Math.max(
            0,
            Math.round(
              catalog?.crops?.crops.find((entry) => entry.id === cropId)
                ?.base_price?.amount_cents ?? 500,
            ),
          );
          const priced = headerMismatchOutcome(
            decision.compatible,
            referencePriceCentsPerBu,
          );
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              id,
              headerId: headerRecord.id,
              cropId,
              detail: decision.detail,
              mismatchLossPct: priced.lossPct,
              mismatchDockageCentsPerBu: priced.dockageCentsPerBu,
            },
          };
        }
      }
      // No header named anywhere: the fleet must still publish a harvest
      // implement scoped to this crop. Specialist potato/beet lifters are
      // self-propelled `kind:'specialist'` machines rather than headers, so a
      // kind === 'header' fallback would reject every root-crop harvest.
      if (
        headerId === undefined &&
        (machine.headerId ?? machine.configure?.headerId) === undefined
      ) {
        const coveringImplement = machines.find((entry) =>
          harvestImplementCoversCrop(entry, cropId),
        );
        if (coveringImplement === undefined) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              id,
              cropId,
              reason: 'no capable harvest implement for this crop',
            },
          };
        }
      }
    }
  }
  const otherOrders = gatedState.workOrders.filter(
    (candidate) => candidate.id !== id,
  );
  // Crew capacity derives from headcount: owner + employed workers. The
  // published overhead reserve holds one crew slot back, so booking at 100%
  // of nominal queues instead of silently succeeding.
  const employedCount = (gatedState.labour?.workers ?? []).filter(
    (w) => w.employed,
  ).length;
  const effectiveCrew = Math.max(effectiveResources.crew, 1 + employedCount);
  const reserveHours = resolveOverheadReserveHours(
    gatedState,
    effectiveResources,
  );
  const schedulableCrew = schedulableCrewSlots(effectiveCrew, reserveHours);
  if (boundMachineIds(otherOrders).includes(machineId)) {
    return { state: gatedState, code: 'MACHINE_BUSY', data: { machineId } };
  }
  if (boundOperatorIds(otherOrders).includes(operatorId)) {
    return { state: gatedState, code: 'OPERATOR_BUSY', data: { operatorId } };
  }
  if (
    boundMachineIds(otherOrders).length >= effectiveResources.machines ||
    boundOperatorIds(otherOrders).length >= schedulableCrew
  ) {
    const queued = queueWorkOrder(order, 'phase_capacity');
    const workOrders = [...gatedState.workOrders];
    workOrders[index] = queued;
    return {
      state: { ...gatedState, workOrders },
      code: 'OK',
      data: queued,
    };
  }

  try {
    let active =
      order.status === 'paused_weather' || order.status === 'paused_operator'
        ? resumeWorkOrder(order, operatorId, gatedState.clock.ticks)
        : activateWorkOrder(
            order.status === 'reserved'
              ? order
              : reserveWorkOrder(order, machineId, operatorId),
            gatedState.clock.ticks,
          );
    // Persist the REI supervisor acknowledgement on the worker/day record.
    if (reiOverrideBy !== undefined) {
      active = { ...active, reiAcknowledgedBy: reiOverrideBy };
    }
    // Persist the attach/change binding: stamp the configured implement and
    // header on the order and the machine, and charge field-edge switch
    // time as extra travel on newly activated (not resumed) orders.
    if (
      binding.attachmentEquipmentId !== undefined ||
      binding.headerEquipmentId !== undefined
    ) {
      active = {
        ...active,
        ...(binding.attachmentEquipmentId !== undefined
          ? { configuredAttachmentId: binding.attachmentEquipmentId }
          : {}),
        ...(binding.headerEquipmentId !== undefined
          ? { configuredHeaderId: binding.headerEquipmentId }
          : {}),
      };
    }
    if (
      binding.switchKm > 0 &&
      active.status === 'active' &&
      order.status !== 'active' &&
      order.status !== 'paused_weather' &&
      order.status !== 'paused_operator'
    ) {
      active = {
        ...active,
        totalDistanceKm: active.totalDistanceKm + binding.switchKm,
        remainingDistanceKm: active.remainingDistanceKm + binding.switchKm,
      };
    }
    const workOrders = [...gatedState.workOrders];
    workOrders[index] = active;
    let machines = gatedState.machinery.machines;
    if (binding.machineStampChanged) {
      machines = machines.map((candidate) =>
        candidate.machineId === machineId
          ? {
              ...candidate,
              ...(binding.attachmentEquipmentId !== undefined
                ? { attachmentId: binding.attachmentEquipmentId }
                : {}),
              ...(binding.headerEquipmentId !== undefined
                ? { headerId: binding.headerEquipmentId }
                : {}),
              configure: {
                ...(candidate.configure ?? {}),
                ...(binding.attachmentEquipmentId !== undefined
                  ? { attachmentId: binding.attachmentEquipmentId }
                  : {}),
                ...(binding.headerEquipmentId !== undefined
                  ? { headerId: binding.headerEquipmentId }
                  : {}),
              },
            }
          : candidate,
      );
    }
    return {
      state: { ...gatedState, machinery: { machines }, workOrders },
      code: 'OK',
      data: active,
    };
  } catch (error) {
    return {
      state: gatedState,
      code: 'VALIDATION_ERROR',
      data: {
        id,
        reason: error instanceof Error ? error.message : 'invalid order state',
      },
    };
  }
}

/** Catalog view the binding resolver needs for power/header validation. */
type BindingCatalog = {
  readonly equipment?: {
    readonly machines: readonly {
      readonly id: string;
      readonly capabilities: readonly string[];
      readonly kind?: string;
      readonly power_hp?: number | null;
      readonly required_power_hp?: number | null;
      readonly working_width_m?: number | null;
      readonly crop_scope?: readonly string[];
    }[];
  };
};

type MachineBinding =
  | {
      readonly ok: true;
      readonly attachmentEquipmentId?: string;
      readonly headerEquipmentId?: string;
      readonly machineStampChanged: boolean;
      readonly switchKm: number;
      readonly transportWidthM: number;
      readonly transportKind?: string;
    }
  | { readonly ok: false; readonly code: string; readonly data: unknown };

/**
 * True when a catalog implement legitimately harvests a crop. Grain/small-
 * grain crops use `kind:'header'`, while root crops use self-propelled
 * `kind:'specialist'` lifters; both publish `harvest` in capabilities and a
 * matching `crop_scope`. Incompatible implements still fail the crop gate.
 */
function harvestImplementCoversCrop(
  entry:
    | {
        readonly kind?: string;
        readonly capabilities?: readonly string[];
        readonly crop_scope?: readonly string[];
      }
    | undefined,
  cropId: string,
): boolean {
  if (entry === undefined) return false;
  if (!(entry.crop_scope ?? []).includes(cropId)) return false;
  if (!(entry.capabilities ?? []).includes('harvest')) return false;
  return entry.kind === 'header' || entry.kind === 'specialist';
}

/**
 * Resolves an optional implement/header binding for activation. Power and
 * capability mismatches raise IMPLEMENT_INCOMPATIBLE here; crop-scope
 * header checks run against the harvest crop when one is bound.
 */
function resolveMachineBinding(
  state: FarmState,
  order: FarmState['workOrders'][number],
  machine: FarmState['machinery']['machines'][number],
  input: Record<string, unknown>,
  catalog: BindingCatalog | undefined,
): MachineBinding {
  const machines = catalog?.equipment?.machines;
  const boundEquip = machine.equipmentId
    ? machines?.find((entry) => entry.id === machine.equipmentId)
    : undefined;
  const attachmentArg =
    stringArgAny(input, 'attachmentId', 'attachment_id') || undefined;
  const headerArg = stringArgAny(input, 'headerId', 'header_id') || undefined;

  let attachmentEquipmentId: string | undefined;
  let attachmentRec:
    | {
        readonly capabilities: readonly string[];
        readonly required_power_hp?: number | null;
        readonly working_width_m?: number | null;
      }
    | undefined;
  if (attachmentArg !== undefined) {
    const fleetMachine = state.machinery.machines.find(
      (candidate) => candidate.machineId === attachmentArg,
    );
    attachmentEquipmentId = fleetMachine?.equipmentId ?? attachmentArg;
    const found = machines?.find((entry) => entry.id === attachmentEquipmentId);
    if (machines !== undefined && found === undefined) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          id: order.id,
          attachmentId: attachmentArg,
          reason: 'unknown implement',
        },
      };
    }
    attachmentRec = found;
  }

  let headerRec:
    | {
        readonly id: string;
        readonly kind?: string;
        readonly crop_scope?: readonly string[];
      }
    | undefined;
  if (headerArg !== undefined) {
    const found = machines?.find((entry) => entry.id === headerArg);
    if (machines !== undefined && found === undefined) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: { id: order.id, headerId: headerArg, reason: 'unknown header' },
      };
    }
    const harvestCropId =
      order.effectData?.kind === 'harvest_crop'
        ? order.effectData.cropId
        : null;
    const rootHarvestBinding =
      found !== undefined &&
      order.operation === 'harvest' &&
      harvestCropId !== null &&
      harvestImplementCoversCrop(found, harvestCropId);
    if (
      found !== undefined &&
      found.kind !== undefined &&
      found.kind !== 'header' &&
      !rootHarvestBinding
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: { id: order.id, headerId: headerArg, reason: 'not a header' },
      };
    }
    headerRec = found;
    if (
      found !== undefined &&
      order.effectData?.kind === 'harvest_crop' &&
      !headerCoversCrop(found.crop_scope ?? [], order.effectData.cropId)
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          id: order.id,
          headerId: found.id,
          cropId: order.effectData.cropId,
          reason: 'header crop scope does not cover this crop',
        },
      };
    }
  }

  const check: ConfigureCheck = checkMachineConfigure({
    powerHp: boundEquip?.power_hp ?? null,
    requiredPowerHp: attachmentRec?.required_power_hp ?? null,
    implementCapabilities: attachmentRec?.capabilities,
    operation: order.operation,
    currentAttachmentId:
      machine.attachmentId ?? machine.configure?.attachmentId,
    currentHeaderId: machine.headerId ?? machine.configure?.headerId,
    nextAttachmentId: attachmentEquipmentId,
    nextHeaderId: headerRec?.id,
  });
  if (!check.ok) {
    return {
      ok: false,
      code: check.code,
      data: { id: order.id, reason: check.reason },
    };
  }
  return {
    ok: true,
    ...(attachmentEquipmentId !== undefined ? { attachmentEquipmentId } : {}),
    ...(headerRec?.id !== undefined ? { headerEquipmentId: headerRec.id } : {}),
    machineStampChanged: check.attachChanged || check.headerChanged,
    switchKm: check.switchKm,
    transportWidthM:
      attachmentRec?.working_width_m ??
      boundEquip?.working_width_m ??
      DEFAULT_TRANSPORT_WIDTH_M,
    ...(boundEquip?.kind !== undefined
      ? { transportKind: boundEquip.kind }
      : {}),
  };
}
