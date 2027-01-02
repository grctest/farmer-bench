/** Machinery configure/attach tool: standalone implement/header planning and binding (09 gaps). */
import {
  CONSTRUCT_SUB_TASKS,
  type ConstructSubTask,
} from '../../engine/application-constraints.ts';
import { BALE_DENSITY_BOUNDS_KG_M3 } from '../../engine/calibration.ts';
import { TRAILER_CONFIGURATIONS } from '../../engine/crop-haul.ts';
import { applyEffects } from '../../engine/effects.ts';
import { updateWorkerDay } from '../../engine/labor.ts';
import {
  checkMachineConfigure,
  factoryOptionCapabilityMismatch,
  factoryOptionsAdjustments,
  fullConditionValueCents,
  headerCoversCrop,
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
  machineServiceOverdue,
  quotedBurnWithWeightL,
  repairQuoteBreakdown,
  resolveFactoryOptions,
  travelSpeedKphFor,
  withRecomputedResale,
} from '../../engine/machinery.ts';
import { operatorQualifiedForOperation } from '../../engine/scheduler/index.ts';
import { MAX_SWITCH_HOURS_PENDING } from '../../engine/scheduler/work-orders.ts';
import {
  COMBINE_BOUNDS,
  MACHINE_PHYSICS_BOUNDS,
} from '../../engine/state/foundation-seams.ts';
import type { MachineState } from '../../engine/state/land-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

type FleetBinding =
  | { readonly ok: true; readonly machine: MachineState }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    };

function resolveFleetBinding(
  state: FarmState,
  id: string,
  label: 'attachmentId' | 'headerId',
): FleetBinding {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === id || candidate.equipmentId === id,
  );
  if (machine === undefined) {
    return {
      ok: false,
      code: 'UNKNOWN_MACHINE',
      data: { machineId: id, [label]: id, enablingTool: 'buy_machine' },
    };
  }
  if (machine.condition <= 0 || machine.outOfService === true) {
    return {
      ok: false,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: {
        machineId: machine.machineId,
        [label]: id,
        enablingTool: 'repair_machine',
      },
    };
  }
  if (
    machine.leased === true &&
    machine.leaseExpiryYearIndex !== undefined &&
    machine.leaseExpiryDay !== undefined &&
    (machine.leaseExpiryYearIndex < state.clock.yearIndex ||
      (machine.leaseExpiryYearIndex === state.clock.yearIndex &&
        machine.leaseExpiryDay <= state.clock.day))
  ) {
    return {
      ok: false,
      code: 'MACHINE_NOT_DELIVERED',
      data: {
        machineId: machine.machineId,
        [label]: id,
        reason: 'lease_expired',
        enablingTool: 'buy_machine',
      },
    };
  }
  if (machineLaidUpForYear(machine, state.clock.yearIndex)) {
    return {
      ok: false,
      code: 'MACHINE_LAID_UP',
      data: {
        machineId: machine.machineId,
        [label]: id,
        layUpYearIndex: machine.layUpYearIndex ?? null,
        enablingTool: 'unlay_machine',
      },
    };
  }
  if (machineGrounded(machine)) {
    return {
      ok: false,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: {
        machineId: machine.machineId,
        [label]: id,
        reason: 'grounded_until_serviced',
        condition: machine.condition,
        enablingTool: 'repair_machine',
      },
    };
  }
  if (!machineDelivered(machine, state.clock.yearIndex, state.clock.day)) {
    return {
      ok: false,
      code: 'MACHINE_NOT_DELIVERED',
      data: {
        machineId: machine.machineId,
        [label]: id,
        availableDay: machine.availableDay ?? null,
        availableYearIndex: machine.availableYearIndex ?? null,
        enablingTool: 'buy_machine',
      },
    };
  }
  if (machineServiceOverdue(machine)) {
    return {
      ok: false,
      code: 'DUE_SERVICE',
      data: {
        machineId: machine.machineId,
        [label]: id,
        enablingTool: 'schedule_maintenance',
      },
    };
  }
  return { ok: true, machine };
}

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
/** Shared configure machine tool entry constant used across machinery configure calculations. */
export const configureMachineToolEntry: OrderedToolDefinition = {
  order: 47.5,
  tool: {
    name: 'configure_machine',
    domain: 'machinery',
    action: 'configure',
    phase: 'M/A/E',
    description:
      'Attach an implement or header to a power unit (or preview the pairing): validates power, capability and header crop_scope, raising IMPLEMENT_INCOMPATIBLE on mismatch; a single-capability attachment may be configured before a work order is bound. Stamps the pairing on the machine and charges field-edge switch time to the bound active order when one exists. Factory options (no_till_coulter, precision_seed_meter, lime_spreader_kit, wheel_ballast_package, guidance_rtk_kit) add stamped weight for planting compaction plus option price; unknown or capability-mismatched options are refused, not silently fitted. implementWeightKg stamps the planting compaction input directly. rockTrapEngaged engages or disengages the machine rock trap so an un-trapped rock strike is shrugged. Combine settings cylinderConcaveMm, fanRpm, groundSpeedKph, rotorSpeedRpm and sieveOpeningMm persist on the machine and apply to later harvests until changed.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
      const index = state.machinery.machines.findIndex(
        (machine) => machine.machineId === machineId,
      );
      if (index < 0) {
        return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
      }
      const machine = state.machinery.machines[index];
      if (machine === undefined) {
        return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
      }
      type CatalogMachine = {
        readonly id: string;
        readonly capabilities: readonly string[];
        readonly kind?: string;
        readonly mount?: string | null;
        readonly power_hp?: number | null;
        readonly required_power_hp?: number | null;
        readonly working_width_m?: number | null;
        readonly working_speed_kph?: number | null;
        readonly crop_scope?: readonly string[];
        readonly ratedLoadT?: number | null;
      };
      const catalogMachines = (
        context?.catalog as
          | {
              readonly equipment?: {
                readonly machines?: readonly CatalogMachine[];
              };
            }
          | undefined
      )?.equipment?.machines;
      const attachmentArg =
        stringArgAny(input, 'attachmentId', 'attachment_id') || undefined;
      const headerArg =
        stringArgAny(input, 'headerId', 'header_id') || undefined;
      const cropArg = stringArgAny(input, 'cropId', 'crop_id') || undefined;
      const subTaskRaw = stringArgAny(input, 'subTask', 'sub_task');
      const subTask =
        subTaskRaw !== undefined &&
        (CONSTRUCT_SUB_TASKS as readonly string[]).includes(subTaskRaw)
          ? (subTaskRaw as ConstructSubTask)
          : undefined;
      const loadRaw = input['actualLoadT'] ?? input['actual_load_t'];
      const actualLoadT =
        typeof loadRaw === 'number' && Number.isFinite(loadRaw) && loadRaw >= 0
          ? Math.min(1_000, loadRaw)
          : undefined;
      const misuseOverride = input['misuseOverride'] === true;
      const liveOrderForMachine = state.workOrders.find(
        (order) =>
          order.machineId === machineId &&
          (order.status === 'active' ||
            order.status === 'reserved' ||
            order.status === 'paused_weather' ||
            order.status === 'paused_operator'),
      );
      const operationArg =
        stringArg(input, 'operation') ||
        (attachmentArg !== undefined
          ? liveOrderForMachine?.operation
          : undefined);
      const installedFieldId =
        stringArgAny(input, 'fieldId', 'field_id') || undefined;
      if (
        installedFieldId !== undefined &&
        !state.fields.some((field) => field.id === installedFieldId)
      ) {
        return {
          state,
          code: 'UNKNOWN_FIELD',
          data: {
            message: 'unknown field',
            enablingTool: 'get_fields',
            fieldId: installedFieldId,
          },
        };
      }
      const rateRaw =
        input['applicationRateMmPerHour'] ??
        input['application_rate_mm_per_hour'];
      if (
        rateRaw !== undefined &&
        (typeof rateRaw !== 'number' ||
          !Number.isFinite(rateRaw) ||
          rateRaw < 0 ||
          rateRaw > 100)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'applicationRateMmPerHour',
            reason: 'rate must be finite and within 0-100 mm/hour',
          },
        };
      }
      // Trailer / load-securement configuration for a haul truck: the label
      // must name a published trailer, never be trusted verbatim.
      const trailerArgRaw = stringArgAny(
        input,
        'trailer',
        'trailerConfig',
        'trailer_config',
      );
      const trailerArg = trailerArgRaw.length > 0 ? trailerArgRaw : undefined;
      const trailerConfig =
        trailerArg === undefined
          ? undefined
          : TRAILER_CONFIGURATIONS[trailerArg];
      if (trailerArg !== undefined && trailerConfig === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'trailer',
            trailer: trailerArg,
            validTrailers: Object.keys(TRAILER_CONFIGURATIONS),
            reason: 'unknown trailer configuration',
          },
        };
      }

      let attachmentEquipmentId: string | undefined;
      let attachmentRec: CatalogMachine | undefined;
      if (attachmentArg !== undefined) {
        const binding = resolveFleetBinding(
          state,
          attachmentArg,
          'attachmentId',
        );
        if (!binding.ok) {
          return { state, code: binding.code, data: binding.data };
        }
        if (binding.machine.machineId === machine.machineId) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              attachmentId: attachmentArg,
              reason: 'a machine cannot be its own attachment',
            },
          };
        }
        attachmentEquipmentId = binding.machine.equipmentId ?? attachmentArg;
        const found = catalogMachines?.find(
          (entry) => entry.id === attachmentEquipmentId,
        );
        if (catalogMachines !== undefined && found === undefined) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              attachmentId: attachmentArg,
              reason: 'unknown implement',
            },
          };
        }
        attachmentRec = found;
      }
      const persistedAttachmentId =
        machine.attachmentId ?? machine.configure?.attachmentId;
      const effectiveAttachmentRec =
        attachmentRec ??
        (persistedAttachmentId === undefined
          ? undefined
          : catalogMachines?.find(
              (entry) => entry.id === persistedAttachmentId,
            ));

      let headerRec: CatalogMachine | undefined;
      if (headerArg !== undefined) {
        const binding = resolveFleetBinding(state, headerArg, 'headerId');
        if (!binding.ok) {
          return { state, code: binding.code, data: binding.data };
        }
        if (binding.machine.machineId === machine.machineId) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              headerId: headerArg,
              reason: 'a machine cannot carry itself as its own header',
            },
          };
        }
        const headerEquipmentId = binding.machine.equipmentId ?? headerArg;
        const found = catalogMachines?.find(
          (entry) => entry.id === headerEquipmentId,
        );
        if (catalogMachines !== undefined && found === undefined) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              headerId: headerArg,
              reason: 'unknown header',
            },
          };
        }
        if (
          found !== undefined &&
          found.kind !== undefined &&
          found.kind !== 'header'
        ) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              headerId: headerArg,
              reason: 'not a header',
            },
          };
        }
        headerRec = found;
        // Header preview against a named crop: the scope check that activation
        // runs against the harvest crop, here run up front.
        if (
          cropArg !== undefined &&
          found !== undefined &&
          !headerCoversCrop(found.crop_scope ?? [], cropArg)
        ) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              headerId: found.id,
              cropId: cropArg,
              reason: 'header crop scope does not cover this crop',
            },
          };
        }
      }

      const boundEquip = machine.equipmentId
        ? catalogMachines?.find((entry) => entry.id === machine.equipmentId)
        : undefined;
      const attachmentMount = effectiveAttachmentRec?.mount ?? null;
      if (
        effectiveAttachmentRec !== undefined &&
        attachmentMount !== null &&
        attachmentMount !== 'self_propelled' &&
        boundEquip !== undefined &&
        boundEquip.kind !== attachmentMount
      ) {
        return {
          state,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: {
            machineId,
            attachmentId: effectiveAttachmentRec.id,
            mount: attachmentMount,
            powerUnitKind: boundEquip.kind ?? null,
            reason: `attachment mounts on a ${attachmentMount}, not a ${boundEquip.kind ?? 'unknown'} power unit`,
          },
        };
      }
      const check = checkMachineConfigure({
        powerHp: boundEquip?.power_hp ?? null,
        requiredPowerHp: effectiveAttachmentRec?.required_power_hp ?? null,
        implementCapabilities: effectiveAttachmentRec?.capabilities,
        operation: operationArg,
        currentAttachmentId:
          machine.attachmentId ?? machine.configure?.attachmentId,
        currentHeaderId: machine.headerId ?? machine.configure?.headerId,
        nextAttachmentId:
          attachmentEquipmentId ??
          (attachmentArg === undefined ? persistedAttachmentId : undefined),
        nextHeaderId: headerRec?.id,
        switchTravelKmh: travelSpeedKphFor(
          machine.equipmentId,
          catalogMachines === undefined
            ? undefined
            : { machines: catalogMachines },
        ),
        headerMount: headerRec?.mount,
        powerUnitKind: boundEquip?.kind,
        subTask,
        ...(effectiveAttachmentRec?.suitableConstructTasks === undefined
          ? {}
          : {
              suitableConstructTasks:
                effectiveAttachmentRec.suitableConstructTasks as readonly ConstructSubTask[],
            }),
        actualLoadT,
        ...(typeof (
          effectiveAttachmentRec?.ratedLoadT ?? boundEquip?.ratedLoadT
        ) === 'number'
          ? {
              ratedLoadT: (effectiveAttachmentRec?.ratedLoadT ??
                boundEquip?.ratedLoadT) as number,
            }
          : {}),
        misuseOverride,
      });
      if (!check.ok) {
        return {
          state,
          code: check.code,
          data: {
            machineId,
            reason: check.reason,
            ...(check.requiredPowerHp === undefined
              ? {}
              : {
                  requiredPowerHp: check.requiredPowerHp,
                  offeredPowerHp: check.offeredPowerHp ?? null,
                }),
          },
        };
      }

      const seedPlateRaw =
        stringArgAny(input, 'seedPlateId', 'seed_plate_id') || undefined;
      if (seedPlateRaw !== undefined && seedPlateRaw.length > 64) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'seedPlateId', reason: 'max 64 chars' },
        };
      }
      // Factory options: validated ids that move capability
      // (via a required attachment capability), stamped weight (planting
      // compaction seam) and price (posted now). Unknown ids and options
      // whose capability the bound attachment lacks are refused.
      const optionsRaw =
        input['options'] ?? input['optionIds'] ?? input['option_ids'];
      let optionIds: string[] = [];
      if (optionsRaw !== undefined) {
        if (
          !Array.isArray(optionsRaw) ||
          optionsRaw.some(
            (entry) => typeof entry !== 'string' || entry.length === 0,
          ) ||
          optionsRaw.length > 8
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'options',
              reason: 'options must be an array of 1..8 option ids',
            },
          };
        }
        optionIds = [...optionsRaw] as string[];
        try {
          resolveFactoryOptions(optionIds);
        } catch {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              options: optionIds,
              reason: 'unknown factory option',
            },
          };
        }
        const stampedAttachmentId =
          attachmentEquipmentId ??
          machine.attachmentId ??
          machine.configure?.attachmentId;
        const stampedRec =
          attachmentRec ??
          (stampedAttachmentId === undefined
            ? undefined
            : catalogMachines?.find(
                (entry) => entry.id === stampedAttachmentId,
              ));
        const machineRec = catalogMachines?.find(
          (entry) => entry.id === machine.equipmentId,
        );
        const mismatch = factoryOptionCapabilityMismatch(optionIds, [
          ...(machineRec?.capabilities ?? []),
          ...(stampedRec?.capabilities ?? []),
        ]);
        if (mismatch !== undefined) {
          return {
            state,
            code: 'IMPLEMENT_INCOMPATIBLE',
            data: {
              machineId,
              optionId: mismatch,
              requiresCapability: resolveFactoryOptions([mismatch])[0]
                ?.requiresCapability,
              attachmentId: stampedAttachmentId ?? null,
              reason:
                'factory option requires an attachment with that capability',
            },
          };
        }
      }
      const installedOptionIds = machine.configure?.installedOptions ?? [];
      const newOptionIds = [...new Set(optionIds)].filter(
        (optionId) => !installedOptionIds.includes(optionId),
      );
      const optionsAdjust =
        newOptionIds.length > 0
          ? factoryOptionsAdjustments(newOptionIds)
          : { weightKg: 0, priceCents: 0 };
      // Implement weight stamps the planting compaction input directly
      // (machinePhysicsForOrder reads configure.implementWeightKg first).
      const weightRaw =
        input['implementWeightKg'] ?? input['implement_weight_kg'];
      if (
        weightRaw !== undefined &&
        (typeof weightRaw !== 'number' ||
          !Number.isFinite(weightRaw) ||
          weightRaw < MACHINE_PHYSICS_BOUNDS.minImplementWeightKg ||
          weightRaw > MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'implementWeightKg',
            reason: `implement weight must be within ${MACHINE_PHYSICS_BOUNDS.minImplementWeightKg}..${MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg} kg`,
          },
        };
      }
      let stampedWeightKg: number | undefined;
      if (typeof weightRaw === 'number') {
        stampedWeightKg = weightRaw + optionsAdjust.weightKg;
      } else if (newOptionIds.length > 0) {
        stampedWeightKg = optionsAdjust.weightKg;
      }
      if (optionsAdjust.priceCents > state.finance.cashCents) {
        return {
          state,
          code: 'INSUFFICIENT_CASH',
          data: {
            enablingTool: 'borrow_operating_line',
            costCents: optionsAdjust.priceCents,
          },
        };
      }
      const ballastRaw = input['ballastKg'] ?? input['ballast_kg'];
      if (
        ballastRaw !== undefined &&
        (typeof ballastRaw !== 'number' ||
          !Number.isFinite(ballastRaw) ||
          ballastRaw < 0 ||
          ballastRaw > MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'ballastKg',
            reason: `ballast must be within 0..${MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg} kg`,
          },
        };
      }
      const tyreRaw = input['tyrePressureKpa'] ?? input['tyre_pressure_kpa'];
      if (
        tyreRaw !== undefined &&
        (typeof tyreRaw !== 'number' ||
          !Number.isFinite(tyreRaw) ||
          tyreRaw < MACHINE_PHYSICS_BOUNDS.minTyrePressureKpa ||
          tyreRaw > MACHINE_PHYSICS_BOUNDS.maxTyrePressureKpa)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'tyrePressureKpa',
            reason: `tyre pressure must be within ${MACHINE_PHYSICS_BOUNDS.minTyrePressureKpa}..${MACHINE_PHYSICS_BOUNDS.maxTyrePressureKpa} kPa`,
          },
        };
      }

      const rowSpacingRaw =
        input['rowSpacingM'] ?? input['row_spacing_m'] ?? input['rowSpacing'];
      if (
        rowSpacingRaw !== undefined &&
        (typeof rowSpacingRaw !== 'number' ||
          !Number.isFinite(rowSpacingRaw) ||
          rowSpacingRaw < 0.1 ||
          rowSpacingRaw > 2.0)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'rowSpacingM',
            reason: 'row spacing must be within 0.1..2.0 m',
          },
        };
      }
      const workingDepthRaw =
        input['workingDepthM'] ??
        input['working_depth_m'] ??
        input['workingDepth'];
      if (
        workingDepthRaw !== undefined &&
        (typeof workingDepthRaw !== 'number' ||
          !Number.isFinite(workingDepthRaw) ||
          workingDepthRaw < 0.005 ||
          workingDepthRaw > 0.2)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'workingDepthM',
            reason: 'working depth must be within 0.005..0.2 m',
          },
        };
      }

      // Baler bale size/density setting lives on the machine configure seam so
      // it persists across passes and stamps every bale lot it makes.
      const baleSizeRaw = input['baleSize'] ?? input['bale_size'];
      if (
        baleSizeRaw !== undefined &&
        baleSizeRaw !== 'round' &&
        baleSizeRaw !== 'square'
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'baleSize',
            baleSize: baleSizeRaw,
            allowed: ['round', 'square'],
          },
        };
      }
      const baleDensityRaw =
        input['baleDensityKgPerM3'] ??
        input['bale_density_kg_per_m3'] ??
        input['baleDensity'];
      if (
        baleDensityRaw !== undefined &&
        (typeof baleDensityRaw !== 'number' ||
          !Number.isFinite(baleDensityRaw) ||
          baleDensityRaw < BALE_DENSITY_BOUNDS_KG_M3.min ||
          baleDensityRaw > BALE_DENSITY_BOUNDS_KG_M3.max)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'baleDensityKgPerM3',
            baleDensityKgPerM3: baleDensityRaw,
            min: BALE_DENSITY_BOUNDS_KG_M3.min,
            max: BALE_DENSITY_BOUNDS_KG_M3.max,
          },
        };
      }
      const baleSettings = {
        ...(machine.configure?.baleSettings ?? {}),
        ...(baleSizeRaw === 'round' || baleSizeRaw === 'square'
          ? { size: baleSizeRaw }
          : {}),
        ...(typeof baleDensityRaw === 'number'
          ? { densityKgPerM3: baleDensityRaw }
          : {}),
      };
      const hasBaleSettings = Object.keys(baleSettings).length > 0;

      // Combine setup lives on the machine seam, not on an order effect, so a
      // configured default survives into every later harvest until changed.
      // Bounds mirror the harvest-order envelope; a rejected configure leaves
      // the stored settings untouched.
      const combineRaw = {
        cylinderConcaveMm:
          input['cylinderConcaveMm'] ??
          input['cylinder_concave_mm'] ??
          input['cylinderConcave'] ??
          undefined,
        fanRpm:
          input['fanRpm'] ?? input['fan_rpm'] ?? input['fanSpeed'] ?? undefined,
        groundSpeedKph:
          input['groundSpeedKph'] ??
          input['ground_speed_kph'] ??
          input['groundSpeed'] ??
          undefined,
        rotorSpeedRpm:
          input['rotorSpeedRpm'] ??
          input['rotor_speed_rpm'] ??
          input['rotorSpeed'] ??
          undefined,
        sieveOpeningMm:
          input['sieveOpeningMm'] ?? input['sieve_opening_mm'] ?? undefined,
      };
      for (const [label, value, min, max] of [
        [
          'cylinderConcaveMm',
          combineRaw.cylinderConcaveMm,
          COMBINE_BOUNDS.minCylinderConcaveMm,
          COMBINE_BOUNDS.maxCylinderConcaveMm,
        ],
        [
          'fanRpm',
          combineRaw.fanRpm,
          COMBINE_BOUNDS.minFanRpm,
          COMBINE_BOUNDS.maxFanRpm,
        ],
        [
          'groundSpeedKph',
          combineRaw.groundSpeedKph,
          COMBINE_BOUNDS.minGroundSpeedKph,
          COMBINE_BOUNDS.maxGroundSpeedKph,
        ],
      ] as const) {
        if (value === undefined) continue;
        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < min ||
          value > max
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: label, value, min, max },
          };
        }
      }
      for (const [label, value] of [
        ['rotorSpeedRpm', combineRaw.rotorSpeedRpm],
        ['sieveOpeningMm', combineRaw.sieveOpeningMm],
      ] as const) {
        if (
          value !== undefined &&
          (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: label,
              reason: 'combine setting must be finite and non-negative',
            },
          };
        }
      }
      const combineSettings = {
        ...(machine.combineSettings ?? {}),
        ...(typeof combineRaw.cylinderConcaveMm === 'number'
          ? { cylinderConcaveMm: combineRaw.cylinderConcaveMm }
          : {}),
        ...(typeof combineRaw.fanRpm === 'number'
          ? { fanRpm: combineRaw.fanRpm }
          : {}),
        ...(typeof combineRaw.groundSpeedKph === 'number'
          ? { groundSpeedKph: combineRaw.groundSpeedKph }
          : {}),
        ...(typeof combineRaw.rotorSpeedRpm === 'number'
          ? { rotorSpeedRpm: combineRaw.rotorSpeedRpm }
          : {}),
        ...(typeof combineRaw.sieveOpeningMm === 'number'
          ? { sieveOpeningMm: combineRaw.sieveOpeningMm }
          : {}),
      };
      const hasCombineSettings = Object.keys(combineSettings).length > 0;

      const rockTrapRaw =
        input['rockTrapEngaged'] ?? input['rock_trap_engaged'];
      if (rockTrapRaw !== undefined && typeof rockTrapRaw !== 'boolean') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'rockTrapEngaged',
            reason: 'rockTrapEngaged must be boolean',
          },
        };
      }
      const rockTrapEngaged =
        typeof rockTrapRaw === 'boolean' ? rockTrapRaw : undefined;

      const stamped = {
        ...machine,
        // A fitted factory kit is part of the asset basis, not just a cash
        // charge: raise the stable full-condition value by its price so NAV
        // and the sale quote both see it after the recalculation below.
        ...(optionsAdjust.priceCents > 0
          ? {
              fullConditionValueCents:
                fullConditionValueCents(machine) + optionsAdjust.priceCents,
              purchaseCostCents:
                (machine.purchaseCostCents ??
                  fullConditionValueCents(machine)) + optionsAdjust.priceCents,
            }
          : {}),
        ...(hasCombineSettings ? { combineSettings } : {}),
        ...(attachmentEquipmentId !== undefined
          ? { attachmentId: attachmentEquipmentId }
          : {}),
        ...(headerRec?.id !== undefined ? { headerId: headerRec.id } : {}),
        ...(installedFieldId !== undefined ? { installedFieldId } : {}),
        ...(typeof rateRaw === 'number'
          ? { applicationRateMmPerHour: rateRaw }
          : {}),
        ...(rockTrapEngaged === undefined
          ? {}
          : {
              rockTrap: {
                ...(machine.rockTrap ?? {}),
                engaged: rockTrapEngaged,
              },
            }),
        configure: {
          ...(machine.configure ?? {}),
          ...(attachmentEquipmentId !== undefined
            ? { attachmentId: attachmentEquipmentId }
            : {}),
          ...(headerRec?.id !== undefined ? { headerId: headerRec.id } : {}),
          ...(seedPlateRaw !== undefined ? { seedPlateId: seedPlateRaw } : {}),
          ...(newOptionIds.length > 0
            ? {
                installedOptions: [
                  ...new Set([...installedOptionIds, ...newOptionIds]),
                ],
              }
            : {}),
          ...(typeof ballastRaw === 'number' ? { ballastKg: ballastRaw } : {}),
          ...(typeof tyreRaw === 'number' ? { tyrePressureKpa: tyreRaw } : {}),
          ...(typeof stampedWeightKg !== 'undefined'
            ? { implementWeightKg: stampedWeightKg }
            : {}),
          ...(hasBaleSettings ? { baleSettings } : {}),
          ...(trailerConfig === undefined ? {} : { trailer: trailerConfig }),
          ...(typeof rowSpacingRaw === 'number'
            ? { rowSpacingM: rowSpacingRaw }
            : {}),
          ...(typeof workingDepthRaw === 'number'
            ? { workingDepthM: workingDepthRaw }
            : {}),
        },
      };
      const machines = [...state.machinery.machines];
      machines[index] =
        optionsAdjust.priceCents > 0
          ? withRecomputedResale(stamped, stamped.condition)
          : stamped;
      // Option price posts now through the existing ledger (equipment /
      // cash); the weight is already stamped above for planting.
      let priced: typeof state = state;
      if (optionsAdjust.priceCents > 0) {
        priced = applyEffects(state, [
          {
            type: 'post',
            memo: `Factory options for ${machineId} (${newOptionIds.join(', ')})`,
            entries: [
              {
                accountId: 'equipment',
                direction: 'debit',
                amountCents: optionsAdjust.priceCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: optionsAdjust.priceCents,
              },
            ],
          },
        ]);
      }

      // Field-edge time: a machine already bound to live work charges the
      // switch trip to that order; otherwise the pairing is a yard preview
      // and the time is reported for planning.
      let affectedOrderId: string | null = null;
      let workOrders = state.workOrders;
      let labour = priced.labour;
      let chargedWorkerId: string | null = null;
      let chargedPayCents = 0;
      let ownerSwitchHours = 0;
      if (check.switchKm > 0) {
        const boundOrderIndex = workOrders.findIndex(
          (order) =>
            order.machineId === machineId &&
            (order.status === 'active' ||
              order.status === 'reserved' ||
              order.status === 'paused_weather' ||
              order.status === 'paused_operator'),
        );
        if (boundOrderIndex >= 0) {
          const boundOrder = workOrders[boundOrderIndex];
          if (boundOrder !== undefined) {
            affectedOrderId = boundOrder.id;
            workOrders = workOrders.map((order, orderIndex) =>
              orderIndex === boundOrderIndex
                ? {
                    ...order,
                    totalDistanceKm: order.totalDistanceKm + check.switchKm,
                    remainingDistanceKm:
                      order.remainingDistanceKm + check.switchKm,
                    switchHoursPending: Math.min(
                      MAX_SWITCH_HOURS_PENDING,
                      (order.switchHoursPending ?? 0) + check.switchHours,
                    ),
                  }
                : order,
            );
            const operatorId = boundOrder.operatorId;
            // A bound order's owner must still pass the scheduler's
            // qualification gate before the switch is charged: fatigue and the
            // published daily band apply exactly as they do to dispatch.
            if (
              operatorId === 'W-owner' &&
              check.switchHours > 0 &&
              !operatorQualifiedForOperation(
                state,
                'W-owner',
                boundOrder.operation,
                boundOrder,
              )
            ) {
              return {
                state,
                code: 'OPERATOR_EXHAUSTED',
                data: {
                  operatorId,
                  id: boundOrder.id,
                  enablingTool: 'advance_one_day',
                },
              };
            }
            if (operatorId === 'W-owner' && check.switchHours > 0) {
              ownerSwitchHours = check.switchHours;
              chargedWorkerId = 'W-owner';
              chargedPayCents = 0;
            }
            const workerIndex =
              labour === undefined || operatorId === null
                ? -1
                : labour.workers.findIndex(
                    (candidate) => candidate.id === operatorId,
                  );
            if (workerIndex >= 0 && check.switchHours > 0) {
              const worker = labour?.workers[workerIndex];
              if (worker !== undefined && labour !== undefined) {
                const updated = updateWorkerDay(worker, {
                  hoursWorked: check.switchHours,
                  overtimeAllowed: true,
                  overtimeMultiplier: 1.5,
                });
                chargedPayCents =
                  updated.payAccruedCents - worker.payAccruedCents;
                chargedWorkerId = worker.id;
                labour = {
                  ...labour,
                  workers: labour.workers.map((candidate, index) =>
                    index === workerIndex ? updated : candidate,
                  ),
                };
              }
            }
          }
        }
      }
      const quote = repairQuoteBreakdown(stamped, 1, false);
      const preWorkQuote = {
        weightUpliftPct: quote.weightUpliftPct,
        optionsPriceCents: optionsAdjust.priceCents,
        optionsWeightKg: optionsAdjust.weightKg,
        burnPer100BaseL: quotedBurnWithWeightL(100, stamped),
        repairQuoteCents: quote.totalCents,
        enablingTool: 'configure_machine',
        calibrationEnablingTool: 'calibrate_equipment',
      } as const;
      return {
        state: {
          ...priced,
          ...(labour === undefined ? {} : { labour }),
          machinery: { machines },
          workOrders,
          ...(ownerSwitchHours > 0 &&
          priced.extendedSystems?.wellbeing !== undefined
            ? {
                extendedSystems: {
                  ...priced.extendedSystems,
                  wellbeing: {
                    ...priced.extendedSystems.wellbeing,
                    workedHoursToday: Math.min(
                      24,
                      (priced.extendedSystems.wellbeing.workedHoursToday ?? 0) +
                        ownerSwitchHours,
                    ),
                  },
                },
              }
            : {}),
        },
        code: 'OK',
        data: {
          machineId,
          ...(attachmentEquipmentId !== undefined
            ? { attachmentId: attachmentEquipmentId }
            : {}),
          ...(headerRec?.id !== undefined ? { headerId: headerRec.id } : {}),
          ...(installedFieldId !== undefined
            ? { installedFieldId, installedFieldStamped: true }
            : {}),
          ...(typeof rateRaw === 'number'
            ? { applicationRateMmPerHour: rateRaw }
            : {}),
          ...(cropArg !== undefined
            ? { cropId: cropArg, headerCoversCrop: true }
            : {}),
          ...(newOptionIds.length > 0
            ? {
                optionsApplied: newOptionIds,
                optionsWeightKg: optionsAdjust.weightKg,
                optionsPriceCents: optionsAdjust.priceCents,
              }
            : {}),
          ...(stampedWeightKg !== undefined
            ? { implementWeightKg: stampedWeightKg }
            : {}),
          ...(typeof rowSpacingRaw === 'number'
            ? { rowSpacingM: rowSpacingRaw }
            : {}),
          ...(typeof workingDepthRaw === 'number'
            ? { workingDepthM: workingDepthRaw }
            : {}),
          ...(hasCombineSettings ? { combineSettings } : {}),
          ...(rockTrapEngaged === undefined ? {} : { rockTrapEngaged }),
          attachChanged: check.attachChanged,
          headerChanged: check.headerChanged,
          switchHours: check.switchHours,
          switchKm: check.switchKm,
          preWorkQuote,
          ...(check.misuseHoursUpliftPct === undefined
            ? {}
            : {
                loaderMisuse: {
                  subTask,
                  hoursUpliftPct: check.misuseHoursUpliftPct,
                  actualLoadT,
                  enablingTool: 'configure_machine',
                },
              }),
          ...(chargedWorkerId === null
            ? {}
            : {
                switchLabour: {
                  workerId: chargedWorkerId,
                  hours: check.switchHours,
                  payCents: chargedPayCents,
                },
              }),
          ...(affectedOrderId === null
            ? { plannedOnly: true }
            : { affectedOrderId }),
        },
      };
    },
  },
};
