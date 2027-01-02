/** Machinery repair tools: dealer and yard repair-as-time plus structures. */
import { Type } from '@sinclair/typebox';
import { applyEffects } from '../../engine/effects.ts';
import { clearLinkedStorageFailure } from '../../engine/infrastructure-assets.ts';
import { updateWorkerDay } from '../../engine/labor.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postOnceKeyedLedgerEntry,
  repairLedgerOnceKey,
} from '../../engine/ledger.ts';
import {
  applyStructureConditionWrite,
  assetFullConditionValueCents,
  fullConditionValueCents,
  isPeakRepairSeason,
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
  machineRepairQuote,
  pausedWorkOrderIdsForMachine,
  readyTickAfterDays,
  repairMachine,
  repairQuoteCents,
  repairValueGainCents,
} from '../../engine/machinery.ts';
import { syncProtectedStructureConditions } from '../../engine/protected-cultivation.ts';
import { equipmentDealerPurchaseQuote } from '../../engine/quote.ts';
import { sensorRecalibrationAction } from '../../engine/sensor-irrigation.ts';
import { consumeShopPart } from '../../engine/shop.ts';
import { assertStateInvariants } from '../../engine/state/invariants.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

/** Yard-repair crew labour in hours (parts, labour and skill gate). */
const REPAIR_YARD_LABOUR_HOURS = 4;

/**
 * Published per-call structure repair gain ceiling. Purpose: a caller cannot
 * jump a bin from poor to full condition in one paid claim; owner: machinery
 * repair tools; sync: applies only to `repair_structure`, not to a completed
 * construct work order, whose gain is bounded by its own spec.
 */
const STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT = 25;

/** Share of a structure's full-condition value charged to add storm hardening. */
const STORM_HARDEN_COST_SHARE = 0.05;

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Machinery, repair, and auctions]]
// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
/** Shared repair tool entries constant used across machinery repair calculations. */
export const repairToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 46,
    tool: {
      name: 'repair_machine',
      domain: 'machinery',
      action: 'repair',
      phase: 'M/A/E',
      description:
        'Repair a machine at its engine-calculated cost. Repairs take calendar time: the machine is down until its ready tick (dealer queue + parts lead time); express service costs +50% and saves a day. Yard repairs (vendor yard) run a day shorter on stocked parts plus crew labour with a skill gate (worker skill must be >= 0.5), at half the cash cost; dealer repairs are cash + longer wait. On an owner-only farm with no worker record the yard path is gated by the owner fatigue seam and the owner is exempt from the skill floor.',
      inputSchema: Type.Object(
        {
          machineId: Type.String({
            description: 'Machine to repair.',
          }),
          conditionGain: Type.Optional(
            Type.Integer({
              minimum: 1,
              maximum: 100,
              default: 20,
              description: 'Condition points to restore (default 20).',
            }),
          ),
          vendor: Type.Optional(
            Type.Union([Type.Literal('dealer'), Type.Literal('yard')], {
              description:
                'dealer (cash, longer queue) or yard (stocked parts plus crew, half cash cost). Yard requires an employed worker.',
            }),
          ),
          workerId: Type.Optional(
            Type.String({
              description: 'Assigned worker for a yard repair.',
            }),
          ),
          express: Type.Optional(
            Type.Boolean({
              description: 'Express service: +50% cost, one day faster.',
            }),
          ),
        },
        { additionalProperties: false },
      ),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const index = state.machinery.machines.findIndex(
          (item) => item.machineId === machineId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const machine = state.machinery.machines[index];
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const conditionGain = numberArg(input, 'conditionGain', 20);
        if (!Number.isFinite(conditionGain) || conditionGain <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'conditionGain' },
          };
        }
        const repairedCondition = Math.min(
          100,
          machine.condition + conditionGain,
        );
        const conditionGainApplied = repairedCondition - machine.condition;
        if (conditionGainApplied === 0 && machine.outOfService !== true) {
          return {
            state,
            code: 'MACHINE_AT_FULL_CONDITION',
            data: { machineId },
          };
        }
        // A repair already in progress owns the machine until its ready tick:
        // a second claim must not re-quote a 1-cent visit, re-post cash or
        // push the downtime out again.
        if (
          machine.outOfService === true &&
          (machine.readyTick ?? 0) > state.clock.ticks
        ) {
          return {
            state,
            code: 'REPAIR_ALREADY_PENDING',
            data: { machineId, readyTick: machine.readyTick ?? 0 },
          };
        }
        const vendorRaw = stringArg(input, 'vendor') || 'dealer';
        if (vendorRaw !== 'dealer' && vendorRaw !== 'yard') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'vendor', vendor: vendorRaw },
          };
        }
        const vendor = vendorRaw as 'yard' | 'dealer';
        // Yard-versus-dealer split: the yard needs a stocked wear
        // part plus crew labour behind a skill gate; the dealer needs cash
        // and runs the longer queue.
        const workerId = stringArgAny(
          input,
          'workerId',
          'worker_id',
          'operatorId',
          'operator',
        );
        let worker:
          | NonNullable<FarmState['labour']>['workers'][number]
          | undefined;
        if (workerId.length > 0 && workerId !== 'W-owner') {
          const found = state.labour?.workers.find(
            (candidate) => candidate.id === workerId,
          );
          if (found === undefined) {
            return {
              state,
              code: 'NO_OPERATOR',
              data: { workerId, enablingTool: 'manage_workforce' },
            };
          }
          if (
            !found.employed ||
            found.injury !== undefined ||
            found.illness !== undefined ||
            found.fatigue >= 90
          ) {
            return { state, code: 'OPERATOR_EXHAUSTED', data: { workerId } };
          }
          if (vendor === 'yard' && found.skill < 0.5) {
            return {
              state,
              code: 'INSUFFICIENT_SKILL',
              data: { workerId, skill: found.skill },
            };
          }
          worker = found;
        } else if (vendor === 'yard') {
          // An omitted workerId still binds a real hand: the work-order
          // operator first, then the owner. Neither half-price cash nor the
          // half-hour shortcut may skip the skill/fatigue gate or the four
          // crew hours by leaving the argument blank.
          const boundOperatorId = state.workOrders.find(
            (candidate) =>
              candidate.machineId === machineId &&
              (candidate.status === 'active' ||
                candidate.status === 'queued' ||
                candidate.status === 'reserved'),
          )?.operatorId;
          const resolvedId =
            workerId === 'W-owner'
              ? 'W-owner'
              : boundOperatorId !== undefined &&
                  boundOperatorId !== 'W-owner' &&
                  state.labour?.workers.some(
                    (candidate) => candidate.id === boundOperatorId,
                  )
                ? boundOperatorId
                : 'W-owner';
          const hand = state.labour?.workers.find(
            (candidate) => candidate.id === resolvedId,
          );
          if (hand !== undefined) {
            if (
              !hand.employed ||
              hand.injury !== undefined ||
              hand.illness !== undefined ||
              hand.fatigue >= 90
            ) {
              return {
                state,
                code: 'OPERATOR_EXHAUSTED',
                data: { workerId: hand.id },
              };
            }
            if (hand.skill < 0.5) {
              return {
                state,
                code: 'INSUFFICIENT_SKILL',
                data: { workerId: hand.id, skill: hand.skill },
              };
            }
            worker = hand;
          } else {
            // Owner-only farms have no worker record: persisted fatigue gates
            // owner labour, while the owner stays exempt from skill floors.
            const wellbeing = state.extendedSystems?.wellbeing;
            if ((wellbeing?.fatigue ?? 0) >= 90) {
              return {
                state,
                code: 'OPERATOR_EXHAUSTED',
                data: { workerId: 'W-owner' },
              };
            }
          }
        }
        let inventory = state.inventory;
        let partsValueCents = 0;
        let consumedShopPart: ReturnType<typeof consumeShopPart>;
        if (vendor === 'yard') {
          const lotIndex = inventory.findIndex(
            (candidate) =>
              candidate.productId === 'spare-parts' && candidate.quantity >= 1,
          );
          if (lotIndex < 0) {
            // A shop part bought through `manage_shop action=order` satisfies
            // the yard gate once it is on hand, so the gate stays replenishable.
            consumedShopPart = consumeShopPart(state);
            if (consumedShopPart === undefined) {
              return {
                state,
                code: 'PARTS_UNAVAILABLE',
                data: {
                  machineId,
                  reason:
                    'yard repair needs a stocked spare-parts lot or an on-hand shop part',
                },
              };
            }
          } else {
            const lot = inventory[lotIndex];
            if (lot === undefined) {
              return {
                state,
                code: 'PARTS_UNAVAILABLE',
                data: { machineId },
              };
            }
            partsValueCents =
              lot.quantity <= 1
                ? lot.valueCents
                : Math.round(lot.valueCents / lot.quantity);
            inventory =
              lot.quantity <= 1
                ? inventory.filter((_, lotIdx) => lotIdx !== lotIndex)
                : inventory.map((candidate, lotIdx) =>
                    lotIdx === lotIndex
                      ? {
                          ...candidate,
                          quantity: candidate.quantity - 1,
                          valueCents: candidate.valueCents - partsValueCents,
                        }
                      : candidate,
                  );
          }
        }
        // Repair as time, not just cash: the dealer queue and a
        // parts lead time gate the return to service; express halves the wait
        // at +50% cost. A stocked spare-parts inventory skips the parts delay.
        // A zero-gain restart of a dead machine still books a minimal visit.
        const express = input['express'] === true;
        const partsInStock =
          vendor === 'yard'
            ? true
            : state.inventory.some(
                (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
              );
        const peakSeason = isPeakRepairSeason(state.clock.day);
        // Resume-on-repair is persisted engine state (B489): the paused
        // operator-held orders bound to this machine are captured here and
        // stored with the repair job; the completion pass resumes exactly them.
        const resumeWorkOrderIds = pausedWorkOrderIdsForMachine(
          state.workOrders,
          machineId,
        );
        // One quote authority: the same record prices the displayed quote and
        // the ledger posting below (parts + labour = repairs debit).
        const quote = machineRepairQuote({
          machine,
          conditionGain,
          express,
          partsInStock,
          peakSeason,
          vendor,
          partsCents: partsValueCents,
          resumeWorkOrderIds,
        });
        const downtimeDays = quote.days;
        const costCents = quote.labourCents;
        const workshopJobId = `WS-R-${machineId}-${state.clock.ticks}`;
        const settlementKey = repairLedgerOnceKey(
          machineId,
          `${workshopJobId}:${machine.condition}:${conditionGainApplied}`,
        );
        // A replayed repair must not post cash or consume parts twice: the
        // settlement once-key is checked before any state write.
        if (hasLedgerOnceKey(state.ledger, settlementKey)) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: { machineId, settlementKey, repairQuote: quote },
          };
        }
        // Published full-basis quote is retained for audit only; the charged
        // quote above is the NAV-consistent amount actually debited.
        const auditFullConditionQuoteCents = repairQuoteCents(
          fullConditionValueCents(machine),
          conditionGainApplied,
          express,
        );
        if (costCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents,
            },
          };
        }
        let labour = state.labour;
        let labourPayCents = 0;
        const labourWorkerId = worker === undefined ? 'W-owner' : worker.id;
        if (vendor === 'yard' && worker !== undefined && labour !== undefined) {
          const updated = updateWorkerDay(worker, {
            hoursWorked: REPAIR_YARD_LABOUR_HOURS,
            overtimeAllowed: true,
            overtimeMultiplier: 1.5,
          });
          labourPayCents = updated.payAccruedCents - worker.payAccruedCents;
          labour = {
            ...labour,
            workers: labour.workers.map((candidate) =>
              candidate.id === worker.id ? updated : candidate,
            ),
          };
        }
        const repaired = {
          ...repairMachine(machine, conditionGainApplied, costCents).machine,
          outOfService: true,
          readyTick: readyTickAfterDays(state.clock.ticks, downtimeDays),
          repairTimeDays: downtimeDays,
          repairVendor: vendor,
          partsStatus:
            vendor === 'yard'
              ? 'in_stock'
              : partsInStock
                ? 'in_stock'
                : express
                  ? 'express'
                  : 'ordered',
          workshopJobId,
          // Always rewrite the persisted resume list: a stale list from an
          // earlier job must not resume orders this repair never paused.
          repairResumeWorkOrderIds: resumeWorkOrderIds,
          ...(express ? { expressRequested: true } : {}),
        };
        const machines = [...state.machinery.machines];
        machines[index] = repaired;
        let workloadState = state;
        if (vendor === 'yard' && worker === undefined) {
          // An owner-only farm has no worker seam to debit; keep the repair
          // hours visible in operator workload accounting.
          const wellbeing = workloadState.extendedSystems?.wellbeing;
          if (wellbeing !== undefined) {
            workloadState = {
              ...workloadState,
              extendedSystems: {
                ...workloadState.extendedSystems,
                wellbeing: {
                  ...wellbeing,
                  workedHoursToday:
                    (wellbeing.workedHoursToday ?? 0) +
                    REPAIR_YARD_LABOUR_HOURS,
                  fatigue: Math.min(
                    100,
                    wellbeing.fatigue + REPAIR_YARD_LABOUR_HOURS,
                  ),
                },
              },
            };
          }
        }
        const settlement = postOnceKeyedLedgerEntry(
          workloadState.ledger,
          workloadState.clock,
          `Equipment repair ${machineId} (${vendor})`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: quote.totalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: quote.labourCents,
            },
            ...(quote.partsCents > 0
              ? [
                  {
                    accountId: 'inventory',
                    direction: 'credit' as const,
                    amountCents: quote.partsCents,
                  },
                ]
              : []),
          ],
          settlementKey,
        );
        if (!settlement.posted) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: { machineId, settlementKey, repairQuote: quote },
          };
        }
        const posted = {
          ...workloadState,
          ledger: settlement.ledger,
          finance: {
            ...workloadState.finance,
            cashCents: accountBalanceCents(settlement.ledger, 'cash'),
          },
        };
        const nextState = {
          ...posted,
          machinery: { machines },
          inventory,
          ...(labour === undefined ? {} : { labour }),
          ...(consumedShopPart === undefined
            ? {}
            : {
                extendedSystems: {
                  ...posted.extendedSystems,
                  shop: consumedShopPart.shop,
                },
              }),
        };
        assertStateInvariants(
          nextState,
          context?.catalog === undefined
            ? undefined
            : { grainHandling: context.catalog.grainHandling },
        );
        const dealerQuote =
          machine.equipmentId === undefined
            ? undefined
            : equipmentDealerPurchaseQuote(state, context?.catalog, {
                equipmentId: machine.equipmentId,
                machineId,
                conditionGainApplied,
                express,
              });
        return {
          state: nextState,
          code: 'OK',
          data: {
            ...repaired,
            ...(dealerQuote === undefined ? {} : { dealerQuote }),
            costCents,
            totalCostCents: quote.totalCents,
            chargedQuoteCents: costCents,
            chargedQuoteBasis: 'current_resale',
            auditFullConditionQuoteCents,
            auditFullConditionQuoteBasis: 'full_condition',
            quoteNote:
              'auditFullConditionQuoteCents is the full-condition audit quote; repairQuote is the single settlement authority (partsCents + labourCents = repairs debit = totalCostCents); chargedQuoteCents/costCents is the cash leg and partsCostCents the inventory leg',
            repairQuote: quote,
            valueBasisCents: fullConditionValueCents(machine),
            valueGainCents: repairValueGainCents(machine, conditionGainApplied),
            netNavCents: quote.netNavCents,
            partsCostCents: quote.partsCents,
            downtimeDays,
            express,
            vendor,
            partsInStock,
            ...(consumedShopPart === undefined
              ? {}
              : { shopPartId: consumedShopPart.partId }),
            labour: {
              workerId: labourWorkerId,
              hours: vendor === 'yard' ? REPAIR_YARD_LABOUR_HOURS : 0,
              payCents: labourPayCents,
            },
          },
        };
      },
    },
  },
  {
    order: 46.5,
    tool: {
      name: 'repair_structure',
      domain: 'machinery',
      action: 'repair_structure',
      phase: 'M/A/E',
      description:
        'Repair a farm structure (barn, shed, grain bin, grain silo, fence, water system, or a protected-cultivation greenhouse, high tunnel, nursery or cold frame) toward full condition at resale-proportional cost. Each call restores at most 25 condition points, priced from the full-condition basis, so a structure with a decayed opening condition is repairable directly; storm-damaged structures are crew-gated (hire a worker first). Pass harden=true to add storm/hail hardening (halves future storm damage) at an extra published cost.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          structureId: { type: 'string' },
          structure_id: { type: 'string' },
          conditionGain: { type: 'number' },
          harden: { type: 'boolean' },
          hardenStorm: { type: 'boolean' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const structureId =
          stringArg(input, 'structureId') || stringArg(input, 'structure_id');
        const index = state.structures.findIndex(
          (item) => item.id === structureId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        const structure = state.structures[index];
        if (structure === undefined) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        const harden =
          input['harden'] === true || input['hardenStorm'] === true;
        const stormDamaged =
          (structure.stormDamagePct ?? 0) > 0 || structure.cause !== undefined;
        const constructOrder = state.workOrders.find(
          (order) =>
            order.status === 'complete' &&
            order.operation === 'construct' &&
            order.effectData?.kind === 'construct_structure' &&
            order.effectData.structureId === structureId &&
            order.id === structure.lastConstructWorkOrderId,
        );
        const constructMachine = state.machinery.machines.find(
          (machine) => machine.machineId === structure.lastConstructMachineId,
        );
        const catalogEquipment = context?.catalog?.equipment.machines.find(
          (entry) => entry.id === constructMachine?.equipmentId,
        );
        const constructReady =
          structure.constructReady === true &&
          constructOrder !== undefined &&
          constructMachine !== undefined &&
          machineDelivered(
            constructMachine,
            state.clock.yearIndex,
            state.clock.day,
          ) &&
          !machineGrounded(constructMachine) &&
          constructMachine.outOfService !== true &&
          !machineLaidUpForYear(constructMachine, state.clock.yearIndex) &&
          (catalogEquipment === undefined ||
            catalogEquipment.capabilities.includes('construct'));
        // A bounded condition-basis repair (gain capped at
        // STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT and priced from the
        // full-condition basis) needs no prior construct order: an opening
        // structure whose condition has decayed must be repairable directly.
        // Storm-damaged repairs stay crew-gated below.
        if (
          stormDamaged &&
          !constructReady &&
          state.labour !== undefined &&
          state.labour.workers.length === 0
        ) {
          return {
            state,
            code: 'NO_CREW',
            data: { structureId, enablingTool: 'hire_worker' },
          };
        }
        const conditionGain = numberArg(input, 'conditionGain', 20);
        if (!Number.isFinite(conditionGain) || conditionGain <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'conditionGain' },
          };
        }
        const boundedGain = Math.min(
          conditionGain,
          STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT,
        );
        const repairedCondition = Math.min(
          100,
          structure.condition + boundedGain,
        );
        const gainApplied = repairedCondition - structure.condition;
        const hardenApplied = harden && structure.stormProtected !== true;
        if (gainApplied <= 0 && !hardenApplied) {
          return {
            state,
            code: 'STRUCTURE_AT_FULL_CONDITION',
            data: { structureId },
          };
        }
        // Charge from the same stable full-condition basis that prices the
        // restored asset; pricing from the written-down resale mints NAV.
        const basis = assetFullConditionValueCents(structure);
        const repairCostCents = Math.max(
          0,
          Math.round((basis * gainApplied) / 100),
        );
        const hardenCostCents = hardenApplied
          ? Math.max(1, Math.round(basis * STORM_HARDEN_COST_SHARE))
          : 0;
        const costCents = Math.max(1, repairCostCents + hardenCostCents);
        if (costCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents,
            },
          };
        }
        const structures = [...state.structures];
        const lossBefore = 100 - structure.condition;
        const stormDamagePct =
          repairedCondition >= 100 || structure.stormDamagePct === undefined
            ? 0
            : lossBefore > 0
              ? Math.round(
                  (structure.stormDamagePct * (100 - repairedCondition)) /
                    lossBefore,
                )
              : 0;
        structures[index] = {
          ...applyStructureConditionWrite(structure, repairedCondition),
          constructReady: false,
          ...(structure.stormDamagePct === undefined ? {} : { stormDamagePct }),
          ...(structure.floodProtected === undefined || repairedCondition < 100
            ? {}
            : { floodProtected: structure.floodProtected }),
          ...(hardenApplied
            ? {
                stormProtected: true,
                stormProtectedYearIndex: state.clock.yearIndex,
                stormProtectedDay: state.clock.day,
              }
            : {}),
        };
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Structure repair ${structureId}`,
            entries: [
              {
                accountId: 'repairs',
                direction: 'debit',
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
            ],
          },
        ]);
        const settled =
          repairedCondition >= 100
            ? clearLinkedStorageFailure(posted, structure, state.clock)
            : posted;
        const repairedState = syncProtectedStructureConditions({
          ...settled,
          structures,
        });
        return {
          state: repairedState,
          code: 'OK',
          data: {
            structureId,
            condition: repairedCondition,
            costCents,
            ...(hardenApplied ? { stormProtected: true, hardenCostCents } : {}),
          },
        };
      },
    },
  },
  {
    order: 46.75,
    tool: {
      name: 'recalibrate_sensor',
      domain: 'observe',
      action: 'recalibrate_sensor',
      phase: 'M/A/E',
      description:
        'Recalibrate a drifted moisture sensor (soil probe, soil-moisture sensor or weather station) at the published service fee. Reduces drift and restores accuracy so irrigation advice tightens again.',
      inputSchema: Type.Object(
        {
          sensorId: Type.String({ description: 'Installed sensor id.' }),
          sensor_id: Type.Optional(
            Type.String({ description: 'Alias for sensorId.' }),
          ),
        },
        { additionalProperties: false },
      ),
      invoke: (state, args) => {
        const input = asRecord(args);
        const sensorId = stringArgAny(input, 'sensorId', 'sensor_id');
        const sensor = (state.sensors ?? []).find(
          (item) => item.id === sensorId,
        );
        if (sensor === undefined) {
          return {
            state,
            code: 'NOT_FOUND',
            data: {
              sensorId,
              reason: 'unknown sensor',
              enablingTool: 'get_sensors',
            },
          };
        }
        const action = sensorRecalibrationAction(state, sensorId);
        if (action === undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              sensorId,
              reason:
                sensor.active !== true
                  ? 'sensor is not active'
                  : 'sensor kind does not support recalibration',
              enablingTool: 'get_sensors',
            },
          };
        }
        const result = action.recalibrate(state, state.clock);
        if (!result.ok) {
          if (result.code === 'INSUFFICIENT_FUNDS') {
            return {
              state,
              code: 'INSUFFICIENT_CASH',
              data: {
                sensorId,
                costCents: action.costCents,
                enablingTool: 'borrow_operating_line',
              },
            };
          }
          if (result.code === 'EXPIRED') {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                sensorId,
                reason: 'sensor is past its service lifetime',
                enablingTool: 'buy_sensor',
              },
            };
          }
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { sensorId, reason: result.code },
          };
        }
        return {
          state: result.state,
          code: 'OK',
          data: { ...result.data, enablingTool: action.enablingTool },
        };
      },
    },
  },
];

/**
 * Structure-only slice of the repair tool set. Purpose: gives the tool map a
 * stable symbol for the `repair_structure` path so it cannot be mistaken for a
 * machine/header repair. Owner: tools/registry/machinery-repair. Sync: this
 * filter must keep exactly the structure entry from `repairToolEntries`.
 */
export const repairStructureToolEntries = repairToolEntries.filter(
  (entry) => entry.tool.name === 'repair_structure',
);
