/** Machinery repair tools: dealer and yard repair-as-time plus structures. */
import { applyEffects } from '../../engine/effects.ts';
import { updateWorkerDay } from '../../engine/labor.ts';
import {
  dealerRepairQuoteCents,
  fullConditionValueCents,
  isPeakRepairSeason,
  readyTickAfterDays,
  repairDowntimeDays,
  repairMachine,
  repairNetNavCents,
  repairQuoteCents,
  repairValueGainCents,
} from '../../engine/machinery.ts';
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
        'Repair a machine at its engine-calculated cost. Repairs take calendar time: the machine is down until its ready tick (dealer queue + parts lead time); express service costs +50% and saves a day. Yard repairs (vendor yard) run a day shorter on stocked parts plus crew labour with a skill gate, at half the cash cost; dealer repairs are cash + longer wait.',
      invoke: (state, args) => {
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
            return { state, code: 'NO_OPERATOR', data: { workerId } };
          }
          if (
            !found.employed ||
            found.injury !== undefined ||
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
        }
        let inventory = state.inventory;
        let partsValueCents = 0;
        if (vendor === 'yard') {
          const lotIndex = inventory.findIndex(
            (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
          );
          if (lotIndex < 0) {
            return {
              state,
              code: 'PARTS_UNAVAILABLE',
              data: {
                machineId,
                reason: 'yard repair needs a stocked spare-parts lot',
              },
            };
          }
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
        const downtimeDays = repairDowntimeDays({
          conditionGain: Math.max(1, conditionGainApplied),
          express,
          partsInStock,
          peakSeason,
          vendor,
        });
        // Published full-basis quote is retained for audit; the cash charge is
        // the NAV-consistent quote against the machine's current resale basis
        // so a dealer repair's asset uplift is not silently cancelled by a
        // charge struck on a larger basis.
        const publishedQuoteCents = repairQuoteCents(
          fullConditionValueCents(machine),
          conditionGainApplied,
          express,
        );
        const quotedCents = dealerRepairQuoteCents(
          machine,
          conditionGainApplied,
          express,
        );
        // Yard labour trades cash for parts + crew time: half the cash quote
        // plus the stocked part plus crew hours through the labour path.
        const costCents =
          vendor === 'yard'
            ? Math.max(1, Math.round(quotedCents / 2))
            : quotedCents;
        if (costCents > state.finance.cashCents) {
          return { state, code: 'INSUFFICIENT_CASH', data: { costCents } };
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
          workshopJobId: `WS-R-${machineId}-${state.clock.ticks}`,
          ...(express ? { expressRequested: true } : {}),
        };
        const machines = [...state.machinery.machines];
        machines[index] = repaired;
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Equipment repair ${machineId} (${vendor})`,
            entries: [
              {
                accountId: 'repairs',
                direction: 'debit',
                amountCents: costCents + partsValueCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
              ...(partsValueCents > 0
                ? [
                    {
                      accountId: 'inventory',
                      direction: 'credit' as const,
                      amountCents: partsValueCents,
                    },
                  ]
                : []),
            ],
          },
        ]);
        return {
          state: {
            ...posted,
            machinery: { machines },
            inventory,
            ...(labour === undefined ? {} : { labour }),
          },
          code: 'OK',
          data: {
            ...repaired,
            costCents,
            publishedQuoteCents,
            valueBasisCents: fullConditionValueCents(machine),
            valueGainCents: repairValueGainCents(
              machine,
              conditionGainApplied,
            ),
            netNavCents: repairNetNavCents(
              machine,
              conditionGainApplied,
              costCents,
            ),
            partsCostCents: partsValueCents,
            downtimeDays,
            express,
            vendor,
            partsInStock,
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
        'Repair a farm structure (barn, shed, bin, fence, water system) toward full condition at resale-proportional cost.',
      invoke: (state, args) => {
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
          structure.condition + conditionGain,
        );
        const gainApplied = repairedCondition - structure.condition;
        if (gainApplied <= 0) {
          return {
            state,
            code: 'STRUCTURE_AT_FULL_CONDITION',
            data: { structureId },
          };
        }
        const costCents = Math.max(
          1,
          Math.round((structure.resaleValueCents * gainApplied) / 100),
        );
        if (costCents > state.finance.cashCents) {
          return { state, code: 'INSUFFICIENT_CASH', data: { costCents } };
        }
        const structures = [...state.structures];
        const fullResaleValueCents =
          structure.fullResaleValueCents ??
          (structure.condition > 0
            ? (structure.resaleValueCents * 100) / structure.condition
            : structure.resaleValueCents);
        structures[index] = {
          ...structure,
          condition: repairedCondition,
          resaleValueCents: Math.max(
            structure.resaleValueCents,
            Math.round((fullResaleValueCents * repairedCondition) / 100),
          ),
          fullResaleValueCents,
          ...(repairedCondition >= 100
            ? { stormDamagePct: 0 }
            : structure.stormDamagePct === undefined
              ? {}
              : { stormDamagePct: structure.stormDamagePct }),
          ...(structure.floodProtected === undefined || repairedCondition < 100
            ? {}
            : { floodProtected: structure.floodProtected }),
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
        return {
          state: { ...posted, structures },
          code: 'OK',
          data: { structureId, condition: repairedCondition, costCents },
        };
      },
    },
  },
];
