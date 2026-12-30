/** Agent tools for husbandry duties and animal life-and-death decisions. */
import { absoluteRunDay } from '../../core/calendar.ts';
import { uniform } from '../../core/rng.ts';
import {
  CULL_PRODUCT_BY_SPECIES,
  livestockProductLotAmounts,
  WOOL_CENTS_PER_LB,
  woolGradeForHerd,
} from '../../engine/animal-enterprises.ts';
import { ANTIBIOTIC_WITHDRAWAL_DAYS } from '../../engine/calibrated-livestock.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  careDutyCoverage,
  careStatus,
  careTaskClaimedThisTick,
  creditCareReserves,
  isCareTask,
  recordCareTask,
} from '../../engine/care.ts';
import { findNeighbour } from '../../engine/community.ts';
import {
  BULK_TANK_CAPACITY_L,
  bulkTankObservation,
  bulkTankServiceable,
  COOL_TANK_COST_CENTS,
  COOLER_SERVICE_COST_CENTS,
  consumeDairyIncidentTick,
  coolerForHerdWithTank,
  dairyIncidentCleanupCostCents,
  type HerdCoolerState,
  MASTITIS_TREATMENT_BASELINE_SCC,
  requiredCoolerCapacityCPerTick,
  servicedCoolerCapacityCPerTick,
  TANK_TEMP_TARGET_C,
} from '../../engine/dairy-operations.ts';
import { validateRegisteredToolReference } from '../../engine/enabling-tool-integrity.ts';
import { incidentGradeWriteDownShare } from '../../engine/grazing.ts';
import { vaccineEfficacy } from '../../engine/herd-work.ts';
import {
  recordOperatorHoursWorked,
  workerAvailable,
  workerWithinDailyShiftCap,
} from '../../engine/labor.ts';
import {
  accountBalanceCents,
  type LedgerEntry,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from '../../engine/livestock-breeding.ts';
import {
  appendGeneticsRecord,
  cullClassForHerd,
  herdMeans,
  nextGeneticsRecordSequence,
  parseAnimalScope,
} from '../../engine/livestock-cohorts.ts';
import { bcsTrend } from '../../engine/livestock-depth.ts';
import { vaccinateHerd } from '../../engine/livestock-disease.ts';
import {
  ageFromWeightDays,
  feedConversionAtWeight,
  weanEligibility,
  weanedHeadPremiumCents,
  weanedSaleProductId,
  weightAtAgeKg,
} from '../../engine/livestock-growth.ts';
import {
  checkLivestockSaleAllowed,
  recordTreatment,
} from '../../engine/livestock-health.ts';
import {
  applyWoolClip,
  disposalClock,
  issueVetScriptForState,
  LATE_DISPOSAL_FINE_CENTS,
  recordFootbath,
  SHEAR_HEAT_RELIEF_MONTHS,
  stockWaterOutage,
  stockWaterOutageRemedy,
  VET_VISIT_FEE_CENTS,
  vetScriptFor,
} from '../../engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import { mineralBalanceReport } from '../../engine/livestock-nutrition.ts';
import {
  applyLateSaleDiscountCents,
  beefCarcassGradeForHerd,
  calfCullGrade,
  dressingShareFor,
  meatChickenGrade,
  sheepCarcassGradeForHerd,
  swineCarcassGradeForHerd,
} from '../../engine/livestock-processing.ts';
import { isRationProduct } from '../../engine/livestock-ration.ts';
import { milkHoldStatus } from '../../engine/livestock-reportable.ts';
import { conditionScoreFromHealth } from '../../engine/livestock-reserves.ts';
import { livestockSaleGate } from '../../engine/livestock-sale-gate.ts';
import {
  livestockWriteOffEntries,
  processedLotProvenance,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import {
  farmWelfare,
  herdWelfare,
  recordWelfareViolation,
  transportWelfare,
} from '../../engine/livestock-welfare.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getReputationScore,
  reputationServiceFeeMultiplier,
} from '../../engine/reputation.ts';
import {
  capacityResourcesForState,
  phaseCapacity,
} from '../../engine/scheduler/capacity.ts';
import {
  FIELD_WORK_MIN_SKILL,
  operatorQualifiedForOperation,
} from '../../engine/scheduler/index.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import {
  appendInstructionAudit,
  nextAuditId,
  scoreWorkInstruction,
} from '../../engine/task-assignments.ts';
import { waterSystemStatus } from '../../engine/water-operations.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  GENERAL_CARE_MIN_SKILL,
  SKILL_REQUIRED_FOR_CARE_TASK,
  SPECIALTY_FOR_CARE_TASK,
} from '../../engine/workforce.ts';
import { liveHeadSaleGateBlock } from '../livestock/registry-livestock.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

const CARE_EXPENSE_ACCOUNT: Readonly<Record<string, string>> =
  CARE_EXPENSE_ACCOUNTS;

/** Approximate calendar month (1-12) for a day-of-year. */
function seasonalMonth(day: number): number {
  return Math.min(12, Math.max(1, Math.floor((day - 1) / 30.4) + 1));
}

/**
 * Binds one chore to qualified crew and prices its hours: dairy chores must
 * consume capacity and pay wages instead of mutating herd state for free.
 * `capacityResourcesForState` is the capacity authority; no caller wage or
 * capacity argument is accepted.
 */
function bindChoreCrew(
  state: FarmState,
  hours: number,
  operatorId: string,
): {
  readonly available: boolean;
  readonly wageCents: number;
  readonly boundWorkerId: string;
  readonly crew: number;
  readonly choreHours: number;
} {
  const crew = capacityResourcesForState(state).crew;
  const choreHours = Math.max(0, hours);
  const hand = (state.labour?.workers ?? []).find(
    (worker) =>
      operatorId !== 'W-owner' &&
      (operatorId === '' || worker.id === operatorId) &&
      worker.employed &&
      workerAvailable(worker, choreHours) &&
      workerWithinDailyShiftCap(state, worker, choreHours),
  );
  if (hand !== undefined) {
    return {
      available: true,
      wageCents: Math.max(0, Math.round(choreHours * hand.hourlyWageCents)),
      boundWorkerId: hand.id,
      crew,
      choreHours,
    };
  }
  return {
    available: crew > 0,
    wageCents: 0,
    boundWorkerId: crew > 0 ? 'owner' : '',
    crew,
    choreHours,
  };
}

/** Pay cost. */
function payCost(
  state: FarmState,
  memo: string,
  amountCents: number,
  accountId: string,
): FarmState {
  if (amountCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, state.clock, memo, [
    { accountId, direction: 'debit', amountCents },
    { accountId: 'cash', direction: 'credit', amountCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Remove head. */
function removeHead(
  state: FarmState,
  herdId: string,
  headCount: number,
  animalIds?: readonly string[],
  weanedHeadRemoved?: number,
): {
  state: FarmState;
  herdValueCents: number;
  animalIds: readonly string[];
} {
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];
  if (index < 0 || herd === undefined) {
    return { state, herdValueCents: 0, animalIds: [] };
  }
  const removal = removeHeadAndValue(herd, headCount, {
    status: 'sold',
    ...(animalIds === undefined ? {} : { animalIds }),
    ...(weanedHeadRemoved === undefined ? {} : { weanedHeadRemoved }),
  });
  const remaining = removal.herd.head;
  const updatedHerd = {
    ...removal.herd,
    productUnits: Math.floor(
      ((herd.productUnits ?? 0) * remaining) / Math.max(1, herd.head),
    ),
  };
  // A herd that still owns a poultry cycle keeps its zero-head row so the
  // incubator, hatchery batches and cycle are not lost on a full liquidation
  // (BR-18). Herds without a cycle are still removed at zero head.
  const livestock: HerdState[] =
    remaining <= 0 && herd.poultryCycle === undefined
      ? state.livestock.filter((_, position) => position !== index)
      : state.livestock.map((candidate, position) =>
          position === index ? updatedHerd : candidate,
        );
  return {
    state: { ...state, livestock },
    herdValueCents: removal.valueRemovedCents,
    animalIds: removal.removedAnimalIds,
  };
}

/** Record sale proceeds against the removed animals' book value. */
function recordSale(
  state: FarmState,
  amountCents: number,
  memo: string,
  livestockBookValueCents = 0,
) {
  const proceedsCents = Math.max(0, Math.round(amountCents));
  const bookValueCents = Math.max(0, Math.round(livestockBookValueCents));
  const marginCents = proceedsCents - bookValueCents;
  const entries: LedgerEntry[] = [];
  if (proceedsCents > 0) {
    entries.push({
      accountId: 'cash',
      direction: 'debit',
      amountCents: proceedsCents,
    });
  }
  if (bookValueCents > 0) {
    entries.push({
      accountId: 'livestock',
      direction: 'credit',
      amountCents: bookValueCents,
    });
  }
  if (marginCents > 0) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: marginCents,
    });
  } else if (marginCents < 0) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'debit',
      amountCents: -marginCents,
    });
  }
  if (entries.length === 0) return state;
  const ledger = postLedgerEntry(state.ledger, state.clock, memo, entries);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Record the book value of animals removed without sale proceeds. */
function recordLivestockWriteOff(
  state: FarmState,
  valueRemovedCents: number,
  memo: string,
): FarmState {
  const entries = livestockWriteOffEntries(valueRemovedCents);
  if (entries.length === 0) return state;
  return {
    ...state,
    ledger: postLedgerEntry(state.ledger, state.clock, memo, entries),
  };
}

/** Record herd movement in state. */
function recordHerdMovementInState(
  state: FarmState,
  herdId: string,
  movement: {
    readonly kind: 'sale' | 'death' | 'transfer';
    readonly head: number;
    readonly note: string;
    readonly animalIds?: readonly string[];
  },
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herdId
        ? appendHerdMovement(candidate, {
            kind: movement.kind,
            head: movement.head,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            premisesId: candidate.premisesId ?? `PREM-${candidate.id}`,
            note: movement.note,
            ...(movement.animalIds === undefined
              ? {}
              : { animalIds: movement.animalIds }),
          })
        : candidate,
    ),
  };
}

// @lat: [[tool-catalog#Tool catalog#Field and animals#Facilities and animal care]]
/** Shared animal care tool entries constant used across animal care calculations. */
const animalCareEntries: readonly OrderedToolDefinition[] = [
  {
    order: 90,
    tool: {
      name: 'husbandry_task',
      domain: 'livestock',
      action: 'husbandry',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Perform a recorded duty of care: feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet or dispose. Water care requires an operating water system and cannot top reserves beyond current-day need (1.5x during drought). Records the ledger and credits feed/water reserves, applies its health effect and pays its published cost. Accepts optional instructionText scored into the instruction audit trail.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const scope = parseAnimalScope(input, herd);
        if (scope.error !== undefined) {
          return {
            state,
            code:
              scope.error.code === 'ANIMAL_NOT_FOUND'
                ? 'ANIMAL_NOT_FOUND'
                : 'VALIDATION_ERROR',
            data: { herdId, ...scope.error.detail },
          };
        }
        const rawTask =
          stringArg(input, 'task') ||
          stringArg(input, 'action') ||
          stringArg(input, 'type') ||
          'inspect';
        if (!isCareTask(rawTask)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { task: rawTask },
          };
        }
        if (rawTask === 'water') {
          if (stockWaterOutage(state, herd, state.clock.day)) {
            return {
              state,
              code: 'WATER_EMPTY',
              data: {
                herdId,
                enablingTool: stockWaterOutageRemedy(state),
                reason:
                  'stock water outage: restore drinkable water before filling',
              },
            };
          }
          const waterSystem = state.structures.find(
            (structure) => structure.id === 'water_system',
          );
          const waterStatus =
            waterSystem === undefined
              ? null
              : waterSystemStatus(
                  state,
                  herd,
                  typeof context?.seed === 'string'
                    ? context.seed
                    : 'farmbench',
                  state.clock.day,
                );
          if (waterSystem === undefined || waterStatus?.failed === true) {
            return {
              state,
              code: 'PREREQUISITE',
              data: {
                herdId,
                prerequisite: 'water_system',
                enablingTool: 'repair_infrastructure_asset',
              },
            };
          }
        }
        const spec = CARE_TASK_SPECS[rawTask];
        // A chore binds qualified crew capacity, not just cash. The operator
        // must resolve to an employed, rested hand (the owner path stays
        // allowed), and the phase's remaining crew hours must cover the task.
        const operatorId = stringArg(input, 'operatorId');
        const operatorWorker =
          operatorId === '' || operatorId === 'W-owner'
            ? undefined
            : state.labour?.workers.find((worker) => worker.id === operatorId);
        const requiredSkill =
          SKILL_REQUIRED_FOR_CARE_TASK[rawTask] ?? GENERAL_CARE_MIN_SKILL;
        const neededSpecialty = SPECIALTY_FOR_CARE_TASK[rawTask];
        let operatorBlocker:
          | { readonly reason: string; readonly enablingTool: string }
          | undefined;
        if (operatorId !== '' && operatorId !== 'W-owner') {
          if (
            operatorWorker === undefined ||
            !workerAvailable(operatorWorker, spec.hours) ||
            !workerWithinDailyShiftCap(state, operatorWorker, spec.hours) ||
            operatorWorker.skill < FIELD_WORK_MIN_SKILL ||
            operatorWorker.skill < requiredSkill
          ) {
            operatorBlocker = {
              reason:
                'operator is not an available, qualified hand with enough daily shift hours',
              enablingTool: 'hire_worker',
            };
          } else if (
            neededSpecialty !== undefined &&
            state.workerSeams?.find((seam) => seam.workerId === operatorId)
              ?.specialty !== neededSpecialty
          ) {
            operatorBlocker = {
              reason: `${neededSpecialty} specialty required for ${rawTask}`,
              enablingTool: 'manage_workforce',
            };
          }
        }
        if (operatorBlocker !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { herdId, task: rawTask, operatorId, ...operatorBlocker },
          };
        }
        const phaseCrewHours = phaseCapacity(
          state.clock,
          capacityResourcesForState(state),
        ).crewHours;
        const claimedCrewHours = state.livestock.reduce(
          (total, candidate) =>
            total +
            (candidate.care?.recentTasks ?? [])
              .filter(
                (record) =>
                  record.yearIndex === state.clock.yearIndex &&
                  record.day === state.clock.day &&
                  record.phase === state.clock.phase,
              )
              .reduce(
                (sum, record) =>
                  sum +
                  (CARE_TASK_SPECS[record.task as keyof typeof CARE_TASK_SPECS]
                    ?.hours ?? 0),
                0,
              ),
          0,
        );
        if (claimedCrewHours + spec.hours > phaseCrewHours) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              herdId,
              task: rawTask,
              reason: 'no qualified crew hours remain in this phase',
              requiredHours: spec.hours,
              availableHours: Math.max(0, phaseCrewHours - claimedCrewHours),
              enablingTool: 'assign_task',
            },
          };
        }
        // One claim per task per phase tick, before any cost is posted. The
        // shared care helper enforces the same rule for every other caller.
        const alreadyRecorded = careTaskClaimedThisTick(
          herd,
          rawTask,
          state.clock,
        );
        if (alreadyRecorded) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              herdId,
              task: rawTask,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              reason: 'care task already recorded for this tick',
            },
          };
        }
        // Crew hours are charged at the bound hand's wage (owner hours are
        // unpriced). Caller-supplied rates or capacity are never accepted.
        const chore =
          spec.wageAccount === undefined
            ? null
            : bindChoreCrew(state, spec.hours, operatorId);
        const totalCostCents = spec.costCents + (chore?.wageCents ?? 0);
        if (state.finance.cashCents < totalCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: totalCostCents,
            },
          };
        }
        const requestedLotId = stringArgAny(input, 'inventoryLotId', 'lotId');
        let feedLotId = requestedLotId;
        if (rawTask === 'feed' && feedLotId === '') {
          feedLotId =
            state.inventory.find(
              (lot) =>
                lot.unit === 'kg' &&
                lot.quantity > 0 &&
                isRationProduct(lot.productId),
            )?.id ?? '';
          if (feedLotId === '') {
            return {
              state,
              code: 'PREREQUISITE',
              data: {
                herdId,
                prerequisite: 'ration inventory lot',
                reason: 'feed credit needs a kg ration lot; buy_input first',
                enablingTool: 'order_input',
              },
            };
          }
        }
        const paid = payCost(
          state,
          `${spec.label}: ${herdId}`,
          spec.costCents,
          CARE_EXPENSE_ACCOUNT[rawTask] ?? 'professional_fees',
        );
        const wagePaid =
          chore === null ||
          chore.wageCents === 0 ||
          spec.wageAccount === undefined
            ? paid
            : payCost(
                paid,
                `${spec.label} wages: ${herdId}`,
                chore.wageCents,
                spec.wageAccount,
              );
        let next = recordCareTask(wagePaid, herdId, rawTask, state.clock);
        const animal = context?.catalog?.animals.animals.find(
          (candidate) => candidate.id === herd.speciesId,
        );
        next = creditCareReserves(next, herdId, rawTask, {
          ...(animal === undefined
            ? {}
            : { dailyFeedKgPerHead: animal.daily_feed_kg_per_head }),
          ...(animal === undefined
            ? {}
            : { dailyWaterLPerHead: animal.daily_water_l_per_head }),
          ...(feedLotId === '' ? {} : { inventoryLotId: feedLotId }),
        });
        let vaccinatedPathogen: string | undefined;
        let vaccineColdChain:
          | { readonly efficacy: number; readonly effective: boolean }
          | undefined;
        if (rawTask === 'vaccinate') {
          vaccinatedPathogen = stringArg(input, 'pathogen') || 'respiratory';
          const efficacy = vaccineEfficacy(state);
          const seed =
            typeof context?.seed === 'string' ? context.seed : 'farmbench';
          const coldChainRoll = uniform(
            seed,
            'livestock',
            state.clock.day,
            `vaccine:${herdId}:${state.clock.yearIndex}`,
            0,
          );
          const effective = coldChainRoll < efficacy;
          vaccineColdChain = { efficacy, effective };
          if (effective) {
            next = {
              ...next,
              livestock: next.livestock.map((candidate) =>
                candidate.id === herdId
                  ? vaccinateHerd(
                      candidate,
                      vaccinatedPathogen ?? 'respiratory',
                      state.clock,
                    )
                  : candidate,
              ),
            };
          }
        }
        // Shearing is committable and rewarded: the clip becomes exactly one
        // wool lot through the shared clip authority (never a lot plus a
        // collectable bucket), and shearing before heat cuts flystrike
        // habitat. The grade is read from the pre-shear herd.
        let woolLb = 0;
        if (rawTask === 'shear' && herd.speciesId === 'sheep') {
          const woolGrade = woolGradeForHerd(herd, state.clock);
          const clip = applyWoolClip(next, herdId, state.clock, {
            grade: woolGrade,
            priceCentsPerLb: WOOL_CENTS_PER_LB * gradeMultiplier(woolGrade),
          });
          woolLb = clip.woolLb;
          next = clip.state;
        }
        // Disposal clock: dead stock leaves inside 24-72 h; stale deaths with
        // no disposal record are fined. Compost-vs-renderer runs the existing
        // compliance path: the renderer collects for a fee; on-farm composting
        // is cheaper but needs a recorded hot pile (bedding task within 30
        // days).
        let disposal:
          | {
              readonly code: string;
              readonly fineCents: number;
              readonly daysSinceDeath: number | null;
              readonly method: string;
              readonly methodCents: number;
            }
          | undefined;
        if (rawTask === 'dispose') {
          const requestedMethod =
            stringArg(input, 'method') ||
            stringArg(input, 'disposalMethod') ||
            'render';
          const method =
            requestedMethod === 'renderer' ? 'render' : requestedMethod;
          if (method !== 'render' && method !== 'compost') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { method, allowed: ['render', 'compost'] },
            };
          }
          const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
          const deathOrdinals = (herd.movements ?? [])
            .filter((movement) => movement.kind === 'death')
            .map((movement) => movement.yearIndex * 365 + movement.day);
          const recorded = next.livestock.find(
            (candidate) => candidate.id === herdId,
          );
          void recorded;
          // Prior disposals only: the current task is the disposal itself.
          const disposeOrdinals = (herd.care?.recentTasks ?? [])
            .filter((task) => task.task === 'dispose')
            .map((task) => task.yearIndex * 365 + task.day);
          const clocked = disposalClock({
            deathOrdinals,
            disposeOrdinals,
            clockOrdinal,
          });
          disposal = {
            code: clocked.code,
            fineCents: clocked.fineCents,
            daysSinceDeath: clocked.daysSinceDeath,
            method,
            methodCents: 0,
          };
          // Compost needs a hot pile: a bedding task within the last 30
          // days proves carbon and turning; without it the pile goes
          // anaerobic and the renderer must come after all.
          if (method === 'compost') {
            const lastBedding = (herd.care?.recentTasks ?? [])
              .filter((task) => task.task === 'bedding')
              .map((task) => task.yearIndex * 365 + task.day);
            const freshPile = lastBedding.some(
              (ordinal) => clockOrdinal - ordinal <= 30,
            );
            if (!freshPile) {
              return {
                state,
                code: 'COMPOST_COLD',
                data: {
                  herdId,
                  disposal,
                  reason:
                    'no fresh bedding pile: compost would go anaerobic, book the renderer',
                },
              };
            }
            disposal = { ...disposal, methodCents: 1500 };
            next = payCost(
              next,
              `Compost dead stock: ${herdId}`,
              1500,
              'losses',
            );
          } else {
            disposal = { ...disposal, methodCents: 5000 };
            next = payCost(
              next,
              `Renderer collection: ${herdId}`,
              5000,
              'losses',
            );
          }
          if (clocked.code === 'DISPOSAL_LATE') {
            const fined = payCost(
              next,
              `Late disposal fine: ${herdId}`,
              LATE_DISPOSAL_FINE_CENTS,
              'losses',
            );
            next = {
              ...fined,
              livestock: fined.livestock.map((candidate) =>
                candidate.id === herdId
                  ? {
                      ...candidate,
                      healthPct: Math.max(0, (candidate.healthPct ?? 100) - 2),
                    }
                  : candidate,
              ),
            };
          }
          // The paid pickup removes the carcasses from the yard, so the
          // deadstock sale gate clears with the disposal record instead of
          // locking every wholesale outlet for the rest of the run.
          next = {
            ...next,
            livestock: next.livestock.map((candidate) =>
              candidate.id === herdId && candidate.individuals !== undefined
                ? {
                    ...candidate,
                    individuals: candidate.individuals.filter(
                      (animal) =>
                        animal.status !== 'dead' &&
                        animal.healthStatus !== 'dead',
                    ),
                  }
                : candidate,
            ),
          };
        }
        // Instruction audit trail (10 B10.1): an explicit wording is scored
        // and linked to the husbandry task so vague stock orders are
        // traceable to outcomes without parsing free text.
        const rawInstruction =
          typeof input['instructionText'] === 'string'
            ? input['instructionText'].trim()
            : typeof input['instruction'] === 'string'
              ? input['instruction'].trim()
              : '';
        let auditId: string | undefined;
        if (rawInstruction.length > 0) {
          auditId = nextAuditId(next);
          next = appendInstructionAudit(next, {
            id: auditId,
            instructionText: rawInstruction.slice(0, 500),
            taskId: `HUSBANDRY-${herdId}`,
            issuedYearIndex: next.clock.yearIndex,
            issuedDay: next.clock.day,
            vagueFlag: scoreWorkInstruction(rawInstruction).quality === 'vague',
          });
        }
        const workedWorkerId =
          chore !== null && chore.boundWorkerId !== 'owner'
            ? chore.boundWorkerId
            : operatorWorker?.id;
        if (workedWorkerId !== undefined) {
          next = recordOperatorHoursWorked(
            next,
            workedWorkerId,
            chore?.choreHours ?? spec.hours,
            absoluteRunDay(next.clock.yearIndex, next.clock.day),
          );
        }
        return {
          state: next,
          code: disposal?.code === 'DISPOSAL_LATE' ? 'DISPOSAL_LATE' : 'OK',
          data: {
            herdId,
            task: rawTask,
            label: spec.label,
            hours: spec.hours,
            costCents: spec.costCents,
            healthDelta: spec.healthDelta,
            ...(chore === null
              ? {}
              : {
                  laborHours: chore.choreHours,
                  wageCents: chore.wageCents,
                  boundWorkerId: chore.boundWorkerId,
                }),
            ...(scope.cohortId === undefined
              ? {}
              : { cohortId: scope.cohortId }),
            ...(scope.animalIds === undefined
              ? {}
              : { animalIds: scope.animalIds }),
            ...(scope.tag === undefined ? {} : { tag: scope.tag }),
            ...(vaccinatedPathogen === undefined ? {} : { vaccinatedPathogen }),
            ...(vaccineColdChain === undefined
              ? {}
              : {
                  vaccineEfficacy: vaccineColdChain.efficacy,
                  vaccineEffective: vaccineColdChain.effective,
                }),
            ...(auditId === undefined ? {} : { auditId }),
            ...(woolLb === 0
              ? {}
              : {
                  woolLb,
                  heatRelief: SHEAR_HEAT_RELIEF_MONTHS.includes(
                    seasonalMonth(state.clock.day),
                  ),
                }),
            ...(disposal === undefined ? {} : { disposal }),
            care: careStatus(
              next.livestock.find((candidate) => candidate.id === herdId) ??
                herd,
              state.clock,
            ),
          },
        };
      },
    },
  },
  {
    order: 91,
    tool: {
      name: 'get_welfare_report',
      domain: 'livestock',
      action: 'get_welfare',
      phase: '*',
      description:
        'Return the derived welfare index per herd and for the whole farm, including buyer-standard status and premium multiplier and the lifecycle-duty to husbandry-task coverage map. Welfare is derived, never stored. Tracked herds also report the BCS trend; mineral herds report the balance chart row.',
      invoke: (initialState, args) => {
        const state = initialState;
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd !== undefined) {
          const report = herdWelfare(state, herd);
          return {
            state,
            code: 'OK',
            data: {
              ...report,
              careDutyCoverage: careDutyCoverage(),
              ...(herd.conditionScoreHistory === undefined
                ? {}
                : { bcsTrend: bcsTrend(herd.conditionScoreHistory) }),
              ...(herd.minerals === undefined
                ? {}
                : {
                    mineralBalance: mineralBalanceReport(herd, state.clock),
                  }),
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            ...farmWelfare(state),
            careDutyCoverage: careDutyCoverage(),
          },
        };
      },
    },
  },
  {
    order: 91.5,
    tool: {
      name: 'track_condition',
      domain: 'livestock',
      action: 'track_condition',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Start or stop body-condition trend tracking for a herd: start seeds the bounded 14-entry score buffer the night tick appends to, stop clears it. Reports the current trend.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const mode = stringArg(input, 'mode') || 'start';
        if (mode !== 'start' && mode !== 'stop') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { mode, allowed: ['start', 'stop'] },
          };
        }
        const index = state.livestock.indexOf(herd);
        const livestock = [...state.livestock];
        if (mode === 'stop') {
          const { conditionScoreHistory: _dropped, ...rest } = herd;
          livestock[index] = rest;
          return {
            state: { ...state, livestock },
            code: 'OK',
            data: { herdId, tracking: false },
          };
        }
        // An opening or bought herd has no stored condition score yet: seed
        // from health so tracking does not start empty (and reads "steady").
        const seeded = herd.conditionScoreHistory ?? [
          Math.max(
            1,
            Math.min(
              5,
              herd.conditionScore ??
                conditionScoreFromHealth(
                  Math.max(0, Math.min(100, herd.healthPct ?? 100)),
                ),
            ),
          ),
        ];
        livestock[index] = { ...herd, conditionScoreHistory: seeded };
        return {
          state: { ...state, livestock },
          code: 'OK',
          data: {
            herdId,
            tracking: true,
            history: seeded,
            trend: bcsTrend(seeded),
          },
        };
      },
    },
  },
  {
    order: 92,
    tool: {
      name: 'cull_livestock',
      domain: 'livestock',
      action: 'cull',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Economic cull of a number of head at the published cull value; records the sale and removes the animals. Reports a state-derived cullClass advisory (and warns when culling a productive dairy cow) but never blocks a lawful cull. Distinct from welfare euthanasia and rehoming.',
      invoke: (initialState, args) => {
        let state = initialState;
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', 1)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        const scope = parseAnimalScope(input, herd);
        if (scope.error !== undefined) {
          return {
            state,
            code:
              scope.error.code === 'ANIMAL_NOT_FOUND'
                ? 'ANIMAL_NOT_FOUND'
                : 'VALIDATION_ERROR',
            data: { herdId, ...scope.error.detail },
          };
        }
        if (
          scope.animalIds !== undefined &&
          scope.animalIds.length !== headCount
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              herdId,
              headCount,
              selectedAnimalCount: scope.animalIds.length,
            },
          };
        }
        const gateResult = liveHeadSaleGateBlock(state, herd, scope.animalIds);
        if (gateResult.block !== null) return gateResult.block;
        state = gateResult.state;
        const ignoredTransportArgs = [
          'transport',
          'transportCondition',
          'transportHours',
          'hours',
        ].filter((key) => input[key] !== undefined);
        const transport = transportWelfare({
          condition: 'standard',
          hours: 4,
          head: headCount,
          welfareScore: herdWelfare(state, herd).score,
        });
        const removed = removeHead(state, herdId, headCount, scope.animalIds);
        // Culls settle at the engine cull value: caller price marks would let
        // the agent set its own cull revenue, so they are accepted for
        // compatibility but never used (no counterparty/contract path exists).
        const callerCullPrice = numberArg(input, 'priceCentsPerHead', -1);
        const cullPricePerKg = numberArg(input, 'priceCentsPerKg', Number.NaN);
        const ignoredCullPriceArgs = [
          ...(Number.isSafeInteger(callerCullPrice) && callerCullPrice >= 0
            ? ['priceCentsPerHead']
            : []),
          ...(Number.isFinite(cullPricePerKg) && cullPricePerKg >= 0
            ? ['priceCentsPerKg']
            : []),
        ];
        const priceDefaulted = true;
        const priceCentsPerHead = defaultCullPriceCentsPerHead({
          speciesId: herd.speciesId,
          ...(herd.avgWeightKg === undefined
            ? {}
            : { avgWeightKg: herd.avgWeightKg }),
          ...(herd.conditionScore === undefined
            ? {}
            : { conditionScore: herd.conditionScore }),
        });
        if (!Number.isSafeInteger(priceCentsPerHead) || priceCentsPerHead < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { priceCentsPerHead },
          };
        }
        const payoutCents = Math.round(
          priceCentsPerHead * headCount * transport.payoutMultiplier,
        );
        const movementState = recordHerdMovementInState(removed.state, herdId, {
          kind: 'sale',
          head: headCount,
          note: 'economic cull',
          ...(removed.animalIds.length === 0
            ? {}
            : { animalIds: removed.animalIds.slice(0, 500) }),
        });
        const preSaleState = transport.violation
          ? recordWelfareViolation(movementState, herdId)
          : movementState;
        let genetics = preSaleState.genetics;
        const cullPrefix = `${herdId}-C${preSaleState.clock.yearIndex}-${preSaleState.clock.day}-`;
        let cullSequence = nextGeneticsRecordSequence(genetics, cullPrefix);
        for (let headIndex = 0; headIndex < headCount; headIndex += 1) {
          genetics = appendGeneticsRecord(genetics, {
            id: `${cullPrefix}${cullSequence}`,
            herdId,
            speciesId: herd.speciesId,
            role: 'offspring',
            status: 'culled',
          });
          cullSequence += 1;
        }
        const sold = recordSale(
          genetics === undefined ? preSaleState : { ...preSaleState, genetics },
          payoutCents,
          `Cull ${herdId} x${headCount}`,
          removed.herdValueCents,
        );
        const cullAssessment = cullClassForHerd(herd);
        return {
          state: sold,
          code: 'OK',
          data: {
            herdId,
            headCount,
            priceCentsPerHead,
            ...(priceDefaulted ? { priceSource: 'cull-value-default' } : {}),
            ignoredArgs: [...ignoredCullPriceArgs, ...ignoredTransportArgs],
            payoutCents,
            remainingHead: Math.max(0, herd.head - headCount),
            reason: stringArg(input, 'reason') || 'economic cull',
            // Advisory only: the state-derived class is published so an agent
            // sees it culled a productive cow, but a lawful cull still settles.
            cullClass: cullAssessment.cullClass,
            cullClassReason: cullAssessment.reason,
            ...(cullAssessment.cullClass === 'prime' &&
            herd.speciesId === 'dairy_cow'
              ? {
                  cullWarning:
                    'culling a productive dairy cow: confirm the replacement pipeline',
                }
              : {}),
            transportCondition: transport.condition,
            transportHours: transport.hours,
            transportScore: transport.transportScore,
            transportShrinkPct: transport.shrinkPct,
            transportMortalityHead: transport.mortalityHead,
            welfareDelta: transport.welfareDelta,
            welfareViolation: transport.violation,
          },
        };
      },
    },
  },
  {
    order: 92.5,
    tool: {
      name: 'process_livestock',
      domain: 'livestock',
      action: 'process_livestock',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Consume cull/processing head and mint a catalog-priced inventory lot (spent-hens, meat-chicken, lamb, pork, graded-carcass, cull-cow or beef-calf) that sell_product accepts. Prices are catalog-derived; caller price marks are ignored. Cash is booked at sale, not at processing.',
      invoke: (inputState, args, context) => {
        let state = inputState;
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', 1)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        const requestedProduct = stringArg(input, 'product');
        // A herd holding weaned calves defaults to the weaned sale product,
        // not the cull product: the cull fallback would bypass the wean gate.
        const weanedProductId = weanedSaleProductId(herd.speciesId);
        const hasWeanedHead =
          Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0;
        const productId =
          requestedProduct.length > 0
            ? requestedProduct
            : hasWeanedHead && weanedProductId !== null
              ? weanedProductId
              : (CULL_PRODUCT_BY_SPECIES[herd.speciesId] ?? '');
        const animal = context?.catalog?.animals.animals.find(
          (candidate) => candidate.id === herd.speciesId,
        );
        const product = context?.catalog?.products.products.find(
          (candidate) => candidate.id === productId,
        );
        if (
          product === undefined ||
          product.category !== 'livestock' ||
          (animal !== undefined && !animal.products.includes(productId))
        ) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: { productId, speciesId: herd.speciesId },
          };
        }
        // Caller-supplied grade and weight never move the settlement: the
        // grade is derived from persisted herd state below.
        const ignoredProcessArgs = [
          'daysSinceBirth',
          'weightKg',
          'grade',
          'avgWeightKg',
        ].filter((key) => input[key] !== undefined);
        const isWeanedSaleProduct = productId === weanedProductId;
        const weanedHeadProcessed = isWeanedSaleProduct
          ? Math.min(
              headCount,
              Number.isSafeInteger(herd.weanedHead) &&
                (herd.weanedHead ?? 0) > 0
                ? Math.min(herd.head, herd.weanedHead ?? 0)
                : 0,
            )
          : 0;
        if (isWeanedSaleProduct) {
          const ageDays =
            herd.daysSinceBirth ??
            (herd.avgWeightKg === undefined
              ? 0
              : (ageFromWeightDays(herd.speciesId, herd.avgWeightKg) ?? 0));
          const weightKg =
            herd.avgWeightKg ?? weightAtAgeKg(herd.speciesId, ageDays);
          const weanGate = weanEligibility({
            speciesId: herd.speciesId,
            ageDays,
            weightKg,
            head: headCount,
          });
          if (!weanGate.eligible) {
            return {
              state,
              code: 'WEAN_NOT_READY',
              data: {
                herdId,
                productId,
                ...weanGate,
                ...(ignoredProcessArgs.length === 0
                  ? {}
                  : { ignoredArgs: [...ignoredProcessArgs] }),
              },
            };
          }
        }
        const scope = parseAnimalScope(input, herd);
        if (scope.error !== undefined) {
          return {
            state,
            code:
              scope.error.code === 'ANIMAL_NOT_FOUND'
                ? 'ANIMAL_NOT_FOUND'
                : 'VALIDATION_ERROR',
            data: { herdId, ...scope.error.detail },
          };
        }
        if (
          scope.animalIds !== undefined &&
          scope.animalIds.length !== headCount
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              herdId,
              headCount,
              selectedAnimalCount: scope.animalIds.length,
            },
          };
        }
        const gate = livestockSaleGate(state, {
          herd,
          ordinal: state.clock.yearIndex * 365 + state.clock.day,
          currentTick: state.clock.ticks,
          ...(scope.animalIds === undefined
            ? {}
            : { animalIds: scope.animalIds }),
        });
        if (!gate.allowed) {
          return {
            state: gate.state,
            code: gate.code,
            data: {
              herdId,
              reason: gate.reason,
              ...(gate.code === 'STANDSTILL_BLOCK'
                ? { daysRemaining: gate.daysRemaining }
                : {}),
              ...(gate.code === 'QUARANTINE_BLOCK'
                ? { pathogen: gate.pathogen }
                : {}),
              ...(gate.code === 'CERTIFICATE_REQUIRED'
                ? { certificateId: gate.certificateId }
                : {}),
              withdrawalTicksRemaining: gate.withdrawalTicksRemaining,
              blockedIds: gate.blockedIds,
              ...(gate.evasionFinePosted
                ? { evasionFineCents: gate.evasionFineCents }
                : {}),
            },
          };
        }
        // A cleared gate can still have posted a standstill-evasion fine:
        // carry its returned state so the fine is not silently dropped.
        state = gate.state;
        if (herd.speciesId === 'feedlot' && productId === 'graded-carcass') {
          const readiness = cullClassForHerd(herd);
          if (readiness.cullClass === 'not_ready') {
            return {
              state,
              code: 'NOT_READY',
              data: {
                herdId,
                productId,
                headCount,
                cullClass: readiness.cullClass,
                reason: readiness.reason,
                enablingTool: 'manage_livestock action:feed',
              },
            };
          }
        }
        const activeGenetics = (state.genetics?.records ?? []).filter(
          (record) => record.herdId === herdId && record.status === 'active',
        );
        const marblingScores = activeGenetics.flatMap((record) => {
          const value = record.epds?.['marbling'];
          return typeof value === 'number' && Number.isFinite(value)
            ? [value]
            : [];
        });
        const welfareScore = herdWelfare(state, herd).score;
        // When cohorts are persisted they are the per-head authority: the
        // head-weighted mean keeps newborn cohorts at their own low weight
        // instead of valuing them at the herd average (SW-18). The single
        // cohort fast path returns the herd's own average unchanged.
        const cohortMeanWeightKg =
          herd.cohorts === undefined || herd.cohorts.length === 0
            ? undefined
            : herdMeans(herd, herd.cohorts).avgWeightKg;
        const avgWeightKg =
          cohortMeanWeightKg ??
          herd.avgWeightKg ??
          DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ??
          0;
        const cullGrade = calfCullGrade({
          avgWeightKg,
          conditionScore:
            herd.conditionScore ??
            conditionScoreFromHealth(herd.healthPct ?? 100),
          welfareScore,
          ...(marblingScores.length === 0
            ? {}
            : {
                epds: {
                  marbling:
                    marblingScores.reduce((sum, value) => sum + value, 0) /
                    marblingScores.length,
                },
              }),
        });
        // Graded cull products use published ladders per species from
        // persisted pen weight, ration, health and disease (beef, shared
        // broiler meat grade, swine, sheep); others keep the generic A/B/C
        // cull ladder. Caller grade labels are never read.
        const feedConversionRatio = feedConversionAtWeight(
          herd.speciesId,
          avgWeightKg,
        );
        const grade =
          productId === 'graded-carcass'
            ? beefCarcassGradeForHerd(herd)
            : productId === 'meat-chicken'
              ? meatChickenGrade({
                  avgWeightKg,
                  healthPct: herd.healthPct ?? 100,
                  welfareScore,
                  diseaseActive: herd.disease !== undefined,
                  quarantined: herd.disease?.quarantined === true,
                  feedConversionRatio,
                })
              : productId === 'pork'
                ? swineCarcassGradeForHerd(herd)
                : productId === 'lamb'
                  ? sheepCarcassGradeForHerd(herd)
                  : cullGrade;
        // The minted lot is priced with the resolved, state-derived grade so
        // the carried book value matches the quality stamped on the lot below.
        // A caller grade/weight label never reaches this calculation.
        const amounts = livestockProductLotAmounts({
          basePriceCents: product.base_price.amount_cents,
          basePriceUnit: product.base_price.unit,
          headCount,
          // SW-18: value the lot at the same head-weighted cohort basis the
          // grade uses, so a herd with newborn head is not priced at the herd
          // average. Falls back to the herd average when no cohorts exist.
          avgWeightKg,
          defaultWeightKg: DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 0,
          grade,
          // Persisted fire/spill incident damage docks the minted lot once,
          // using the grazing authority shared with the Night write-down.
          gradeWriteDownShare: incidentGradeWriteDownShare(herd),
          // One carcass basis: a meat lot is dressed weight, not live pounds.
          dressingShare: dressingShareFor(herd.speciesId),
        });
        if (amounts === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { productId, headCount, reason: 'no catalog price basis' },
          };
        }
        // Carry the processing-time quality on the lot: the sale outlet must
        // not recover a premium by forgetting the herd it came from.
        const processingQuality = {
          grade,
          welfareScore,
          avgWeightKg,
          healthPct: herd.healthPct ?? 100,
          diseaseActive: herd.disease !== undefined,
          ...(productId === 'meat-chicken' ? { feedConversionRatio } : {}),
        };
        // Bounded late-sale haircut shared with the send_to_processing outlet:
        // a batch held past its market window wasted feed, priced once here.
        const lateSaleFeedWaste = gate.lateSaleFeedWaste === true;
        const lateSaleSettlement = applyLateSaleDiscountCents(
          amounts.valueCents,
          lateSaleFeedWaste,
        );
        const settledValueCents = lateSaleSettlement.netCents;
        const removed = removeHead(
          state,
          herdId,
          headCount,
          scope.animalIds,
          isWeanedSaleProduct ? weanedHeadProcessed : undefined,
        );
        const moved = recordHerdMovementInState(removed.state, herdId, {
          kind: 'transfer',
          head: headCount,
          note: `processed to ${productId}`,
          ...(removed.animalIds.length === 0
            ? {}
            : { animalIds: removed.animalIds.slice(0, 500) }),
        });
        const lotId = `PROC-${herdId}-${state.clock.yearIndex}-${state.clock.day}-${state.ledger.postings.length + 1}`;
        const processingGainCents = settledValueCents - removed.herdValueCents;
        const processingEntries: LedgerEntry[] = [
          {
            accountId: 'inventory',
            direction: 'debit',
            amountCents: settledValueCents,
          },
        ];
        if (removed.herdValueCents > 0) {
          processingEntries.push({
            accountId: 'livestock',
            direction: 'credit',
            amountCents: removed.herdValueCents,
          });
        }
        if (processingGainCents > 0) {
          processingEntries.push({
            accountId: 'livestock_sales',
            direction: 'credit',
            amountCents: processingGainCents,
          });
        } else if (processingGainCents < 0) {
          processingEntries.push({
            accountId: 'livestock_sales',
            direction: 'debit',
            amountCents: -processingGainCents,
          });
        }
        const ledger = postLedgerEntry(
          moved.ledger,
          state.clock,
          `Process ${headCount} ${herd.speciesId} to ${productId}`,
          processingEntries,
        );
        return {
          state: {
            ...moved,
            ledger,
            inventory: [
              ...moved.inventory,
              {
                id: lotId,
                productId,
                quantity: amounts.quantity,
                unit: amounts.unit,
                valueCents: settledValueCents,
                grade,
                processingQuality,
                ...processedLotProvenance(herd.id, headCount),
                ...(weanedHeadProcessed <= 0
                  ? {}
                  : {
                      weanedPremiumCents: weanedHeadPremiumCents(
                        herd.speciesId,
                        weanedHeadProcessed,
                      ),
                    }),
                // Lineage is read from the persisted herd record and clock,
                // never from caller args, so the finished meat lot stays
                // traceable at every downstream sale outlet.
                origin: {
                  herdId: herd.id,
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                },
                processedFromLotId: herd.id,
              },
            ],
          },
          code: 'OK',
          data: {
            herdId,
            productId,
            headCount,
            lotId,
            quantity: amounts.quantity,
            unit: amounts.unit,
            valueCents: settledValueCents,
            priceSource: 'catalog',
            grade,
            lateSaleFeedWaste,
            lateSaleDiscountCents: lateSaleSettlement.discountCents,
            ...(productId === 'meat-chicken' ? { feedConversionRatio } : {}),
            ...(ignoredProcessArgs.length === 0
              ? {}
              : { ignoredArgs: [...ignoredProcessArgs] }),
            remainingHead: Math.max(0, herd.head - headCount),
          },
        };
      },
    },
  },
  {
    order: 92.9,
    tool: {
      name: 'issue_vet_script',
      domain: 'livestock',
      action: 'issue_vet_script',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Pay the published vet-visit fee to put a vet script on file for a named herd and procedure; euthanasia and vet visits require the script before they can be booked.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const kind = stringArg(input, 'kind') || 'vet_visit';
        if (kind !== 'euthanasia' && kind !== 'vet_visit') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, allowed: ['euthanasia', 'vet_visit'] },
          };
        }
        // Reuses the published vet-visit fee; no new price is invented here.
        const feeCents = VET_VISIT_FEE_CENTS;
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: feeCents,
            },
          };
        }
        const paid = payCost(
          state,
          `Vet script: ${herdId} ${kind}`,
          feeCents,
          'veterinary',
        );
        const issued = issueVetScriptForState({
          state: paid,
          herdId,
          kind: kind as 'euthanasia' | 'vet_visit',
        });
        return {
          state: adjustReputation(
            issued,
            COUNTERPARTY.vet,
            1,
            'vet script issued',
            state.clock,
          ),
          code: 'OK',
          data: {
            herdId,
            kind,
            feeCents,
            script: vetScriptFor(issued, herdId, kind),
          },
        };
      },
    },
  },
  {
    order: 93,
    tool: {
      name: 'euthanize_livestock',
      domain: 'livestock',
      action: 'euthanize',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Welfare euthanasia signed by a vet: pays the vet fee and disposal cost, removes the animals and records the disposal duty. Never a free kill.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        // A vet-signed procedure needs the script on file before any fee is
        // charged or herd state changes; issue_vet_script is the priced path.
        if (vetScriptFor(state, herdId, 'euthanasia') === undefined) {
          return {
            state,
            code: 'VET_SCRIPT_REQUIRED',
            data: { herdId, enablingTool: 'issue_vet_script' },
          };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', 1)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        const reason = stringArg(input, 'reason');
        if (reason.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'euthanasia requires a recorded reason' },
          };
        }
        const euthScope = parseAnimalScope(input, herd);
        if (euthScope.error !== undefined) {
          return {
            state,
            code:
              euthScope.error.code === 'ANIMAL_NOT_FOUND'
                ? 'ANIMAL_NOT_FOUND'
                : 'VALIDATION_ERROR',
            data: { herdId, ...euthScope.error.detail },
          };
        }
        // The vet's persisted standing prices the signed procedure; no caller
        // argument can supply a score, band or multiplier.
        const feeMultiplier = reputationServiceFeeMultiplier(
          getReputationScore(state, COUNTERPARTY.vet),
        );
        const vetFeeCents = Math.round(15_000 * feeMultiplier);
        const disposalCents = Math.round(2_500 * headCount * feeMultiplier);
        const costCents = vetFeeCents + disposalCents;
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
            },
          };
        }
        const paid = payCost(
          state,
          `Euthanize ${herdId} x${headCount}`,
          costCents,
          'veterinary',
        );
        const removed = removeHead(paid, herdId, headCount);
        const writtenOff = recordLivestockWriteOff(
          removed.state,
          removed.herdValueCents,
          `Euthanize livestock book value: ${herdId}`,
        );
        const next = recordCareTask(
          recordHerdMovementInState(writtenOff, herdId, {
            kind: 'death',
            head: headCount,
            note: `euthanasia: ${reason}`,
            ...(euthScope.animalIds === undefined
              ? {}
              : { animalIds: euthScope.animalIds }),
          }),
          herdId,
          'dispose',
          state.clock,
        );
        return {
          state: adjustReputation(
            next,
            COUNTERPARTY.vet,
            1,
            'vet procedure settled',
            state.clock,
          ),
          code: 'OK',
          data: {
            herdId,
            headCount,
            reason,
            vetFeeCents,
            disposalCents,
            costCents,
            ...(euthScope.cohortId === undefined
              ? {}
              : { cohortId: euthScope.cohortId }),
            ...(euthScope.animalIds === undefined
              ? {}
              : { animalIds: euthScope.animalIds }),
            ...(euthScope.tag === undefined ? {} : { tag: euthScope.tag }),
          },
        };
      },
    },
  },
  {
    order: 94,
    tool: {
      name: 'rehome_livestock',
      domain: 'livestock',
      action: 'rehome',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Rehome animals to a sanctuary or neighbour for a small fee. Improves community standing and leaves no carcass. This is the plant-only exit from the starter flock.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArg(input, 'herdId');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', 1)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        // Batch by default; individual opt-in via animalIds[]/tag/cohortId.
        const rehomeScope = parseAnimalScope(input, herd);
        if (rehomeScope.error !== undefined) {
          return {
            state,
            code:
              rehomeScope.error.code === 'ANIMAL_NOT_FOUND'
                ? 'ANIMAL_NOT_FOUND'
                : 'VALIDATION_ERROR',
            data: { herdId, ...rehomeScope.error.detail },
          };
        }
        const recipientId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'recipient',
        );
        const recipient =
          recipientId.length > 0
            ? findNeighbour(state, recipientId)
            : undefined;
        const feeCents = numberArg(
          input,
          'feeCents',
          numberArg(input, 'fee_cents', 500 * headCount),
        );
        if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
          return { state, code: 'VALIDATION_ERROR', data: { feeCents } };
        }
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: feeCents,
            },
          };
        }
        const paid = payCost(
          state,
          `Rehome ${herdId} x${headCount}`,
          feeCents,
          'professional_fees',
        );
        const removed = removeHead(paid, herdId, headCount);
        const writtenOff = recordLivestockWriteOff(
          removed.state,
          removed.herdValueCents,
          `Rehome livestock book value: ${herdId}`,
        );
        let next: FarmState = recordHerdMovementInState(writtenOff, herdId, {
          kind: 'transfer',
          head: headCount,
          note: 'rehomed',
          ...(rehomeScope.animalIds === undefined
            ? {}
            : { animalIds: rehomeScope.animalIds }),
        });
        next = recipient
          ? {
              ...next,
              neighbours: (next.neighbours ?? []).map((neighbour) =>
                neighbour.id === recipient.id
                  ? {
                      ...neighbour,
                      standing: Math.min(100, neighbour.standing + 5),
                      lastInteractionYearIndex: state.clock.yearIndex,
                      lastInteractionDay: state.clock.day,
                    }
                  : neighbour,
              ),
            }
          : next;
        next = adjustReputation(
          next,
          COUNTERPARTY.processor,
          2,
          `animals rehomed: ${herdId}`,
          state.clock,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            herdId,
            headCount,
            feeCents,
            recipientId: recipient?.id ?? null,
            remainingHead: Math.max(0, herd.head - headCount),
            ...(rehomeScope.cohortId === undefined
              ? {}
              : { cohortId: rehomeScope.cohortId }),
            ...(rehomeScope.animalIds === undefined
              ? {}
              : { animalIds: rehomeScope.animalIds }),
            ...(rehomeScope.tag === undefined ? {} : { tag: rehomeScope.tag }),
          },
        };
      },
    },
  },
  {
    order: 94.4,
    tool: {
      name: 'dip_footbath',
      domain: 'livestock',
      action: 'dip_footbath',
      phase: 'M/A/E',
      description:
        'Paid ruminant footbath. Writes a resettable stamp that clears the wet-weather lameness penalty for 21 days; without a recent bath sheep, beef and dairy herds take a nightly lameness health penalty.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const feeCents = 1_000;
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: feeCents,
            },
          };
        }
        const paid = payCost(
          state,
          `Footbath: ${herdId}`,
          feeCents,
          'veterinary',
        );
        return {
          state: {
            ...paid,
            livestock: paid.livestock.map((candidate) =>
              candidate.id === herdId
                ? recordFootbath(candidate, state.clock)
                : candidate,
            ),
          },
          code: 'OK',
          data: { herdId, costCents: feeCents },
        };
      },
    },
  },
  {
    order: 94.5,
    tool: {
      name: 'manage_dairy',
      domain: 'livestock',
      action: 'manage_dairy',
      phase: 'M/A/E',
      description:
        'Bulk-tank cold chain and paid CIP: action=bind_tank (bind a delivered, serviceable bulk_tank machine to this herd as its cooler and 2,000 L volume gate), action=cool_tank (paid emergency cool-down to 3 C), action=service_cooler (paid cooler sized to ambient heat), action=treat_mastitis (one paid antibiotic course per phase: clears active mastitis cases and raised SCC, posts a withdrawal that blocks milk sale), action=clean_spill / action=repair_fire (one paid CIP per phase consuming persisted dairy spill/fire cleanliness debt with bounded residual history), action=get_dairy_status (tank temperature, installed and required cooler capacity, graded dump share, bound machine). Ambient heat warms the tank every tick unless the cooler removes it.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) =>
            candidate.id === herdId && candidate.speciesId === 'dairy_cow',
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const boundTank =
          herd.tankMachineId === undefined
            ? undefined
            : state.machinery.machines.find(
                (candidate) => candidate.machineId === herd.tankMachineId,
              );
        const cooler = coolerForHerdWithTank({
          herd: herd as HerdState & { cooler?: HerdCoolerState },
          ...(boundTank === undefined ? {} : { tank: boundTank }),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        // Single temperature authority: bulkTankObservation owns tankTempC and
        // dumpShare (same source as the sale gate); never re-derive a mean here.
        const milkTank = bulkTankObservation([herd]);
        const tankTempC = milkTank.tankTempC;
        const ambientC = weatherForRunDay({
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        }).tMaxC;
        const requiredCapacityCPerTick = requiredCoolerCapacityCPerTick(
          ambientC,
          tankTempC,
        );
        if (action === 'bind_tank') {
          const machineId = stringArgAny(input, 'machineId', 'machine_id');
          const machine = state.machinery.machines.find(
            (candidate) =>
              candidate.machineId === machineId &&
              candidate.equipmentId === 'bulk_tank',
          );
          if (machine === undefined) {
            return {
              state,
              code: 'UNKNOWN_MACHINE',
              data: { herdId, machineId, enablingTool: 'buy_machine' },
            };
          }
          if (
            !bulkTankServiceable(
              machine,
              state.clock.yearIndex,
              state.clock.day,
            )
          ) {
            return {
              state,
              code: 'COOLER_UNAVAILABLE',
              data: { herdId, machineId, enablingTool: 'repair_machine' },
            };
          }
          return {
            state: {
              ...state,
              livestock: state.livestock.map((candidate) =>
                candidate.id === herdId
                  ? { ...candidate, tankMachineId: machineId }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              herdId,
              machineId,
              capacityL: BULK_TANK_CAPACITY_L,
              cooler,
            },
          };
        }
        if (action === 'cool_tank') {
          if (state.finance.cashCents < COOL_TANK_COST_CENTS) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                requiredCents: COOL_TANK_COST_CENTS,
              },
            };
          }
          const paid = payCost(
            state,
            `Emergency tank cool-down: ${herdId}`,
            COOL_TANK_COST_CENTS,
            'utilities',
          );
          return {
            state: {
              ...paid,
              livestock: paid.livestock.map((candidate) =>
                candidate.id === herdId
                  ? { ...candidate, tankTempC: TANK_TEMP_TARGET_C }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              herdId,
              costCents: COOL_TANK_COST_CENTS,
              tankTempC: TANK_TEMP_TARGET_C,
            },
          };
        }
        if (action === 'service_cooler') {
          if (state.finance.cashCents < COOLER_SERVICE_COST_CENTS) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                requiredCents: COOLER_SERVICE_COST_CENTS,
              },
            };
          }
          const paid = payCost(
            state,
            `Bulk-tank cooler service: ${herdId}`,
            COOLER_SERVICE_COST_CENTS,
            'repairs',
          );
          const servicedCapacity = servicedCoolerCapacityCPerTick(ambientC);
          return {
            state: {
              ...paid,
              events: paid.events.map((event) =>
                event.eventId === 'cooler_failure' &&
                event.startTick <= state.clock.ticks &&
                state.clock.ticks < event.expiresAtTick
                  ? { ...event, expiresAtTick: state.clock.ticks }
                  : event,
              ),
              livestock: paid.livestock.map((candidate) =>
                candidate.id === herdId
                  ? {
                      ...candidate,
                      cooler: {
                        capacityCPerTick: servicedCapacity,
                        working: true,
                        lastServiceYearIndex: state.clock.yearIndex,
                        lastServiceDay: state.clock.day,
                      },
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              herdId,
              costCents: COOLER_SERVICE_COST_CENTS,
              ambientC,
              installedCapacityCPerTick: servicedCapacity,
            },
          };
        }
        if (action === 'treat_mastitis') {
          const activeCases = Math.max(0, herd.mastitis ?? 0);
          const priorScc =
            typeof herd.scc === 'number' && Number.isFinite(herd.scc)
              ? Math.max(0, herd.scc)
              : 0;
          if (activeCases <= 0 && priorScc <= MASTITIS_TREATMENT_BASELINE_SCC) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                herdId,
                reason: 'no active mastitis cases or raised SCC',
              },
            };
          }
          const costCents = VET_VISIT_FEE_CENTS;
          if (state.finance.cashCents < costCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                herdId,
                requiredCents: costCents,
              },
            };
          }
          // One posted course per phase: the once-key stops a repeat call from
          // charging twice or clearing a fresh case twice in the same phase.
          const onceKey = `dairy-mastitis-treatment:${herdId}:${state.clock.yearIndex}:${state.clock.day}:${state.clock.phase}`;
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Mastitis treatment: ${herdId}`,
            [
              {
                accountId: 'veterinary',
                direction: 'debit',
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
            ],
            onceKey,
          );
          if (ledger === state.ledger) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                herdId,
                reason: 'mastitis treatment already posted in this phase',
              },
            };
          }
          const paid: FarmState = {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
          const withdrawalTicks = Math.round(
            (ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours / 24) * 4,
          );
          const treatment = recordTreatment(
            herdId,
            'mastitis-antibiotic',
            state.clock.ticks,
            withdrawalTicks,
            undefined,
            `mastitis:${state.clock.yearIndex}:${state.clock.day}:${state.clock.phase}`,
          );
          const sccAfter = Math.min(priorScc, MASTITIS_TREATMENT_BASELINE_SCC);
          return {
            state: {
              ...paid,
              livestock: paid.livestock.map((candidate) =>
                candidate.id === herdId
                  ? {
                      ...candidate,
                      mastitis: 0,
                      scc: sccAfter,
                      treatments: [...(candidate.treatments ?? []), treatment],
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              herdId,
              costCents,
              clearedCases: activeCases,
              sccAfter,
              treatmentId: treatment.id,
              withdrawalTicks,
            },
          };
        }
        if (action === 'clean_spill' || action === 'repair_fire') {
          const expectedKind = action === 'clean_spill' ? 'spill' : 'fire';
          const incident = herd.incident;
          if (
            incident === undefined ||
            incident.kind !== expectedKind ||
            !(incident.severityPoints > 0)
          ) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                herdId,
                reason: `no live dairy ${expectedKind} incident`,
              },
            };
          }
          if (careTaskClaimedThisTick(herd, 'clean', state.clock)) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: { herdId, reason: 'CIP already claimed in this phase' },
            };
          }
          const points = Math.max(
            1,
            Math.min(100, Math.floor(incident.severityPoints)),
          );
          const costCents = dairyIncidentCleanupCostCents(points);
          if (state.finance.cashCents < costCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                herdId,
                requiredCents: costCents,
              },
            };
          }
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Dairy CIP ${expectedKind}: ${herdId}`,
            [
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
            `dairy-cip:${herdId}:${expectedKind}:${state.clock.yearIndex}:${state.clock.day}:${state.clock.phase}`,
          );
          if (ledger === state.ledger) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                herdId,
                reason: 'CIP charge already posted in this phase',
              },
            };
          }
          const paid = {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
          const cleaned = consumeDairyIncidentTick(
            points,
            incident.history ?? [],
          );
          const stamped = recordCareTask(paid, herdId, 'clean', state.clock);
          return {
            state: {
              ...stamped,
              livestock: stamped.livestock.map((candidate) =>
                candidate.id === herdId
                  ? {
                      ...candidate,
                      incident: {
                        ...incident,
                        severityPoints: cleaned.residualSeverity,
                        history: cleaned.history,
                      },
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              herdId,
              kind: expectedKind,
              cleanedPoints: points,
              costCents,
              residualSeverity: cleaned.residualSeverity,
              enablingTool: 'manage_dairy',
            },
          };
        }
        if (action === 'get_dairy_status') {
          return {
            state,
            code: 'OK',
            data: {
              herdId,
              tankMachineId: herd.tankMachineId ?? null,
              tankTempC,
              cooler,
              ambientC,
              requiredCapacityCPerTick,
              holdsTarget: cooler.capacityCPerTick >= requiredCapacityCPerTick,
              dumpShare: milkTank.dumpShare,
              ...(() => {
                const hold = milkHoldStatus(herd, state.clock.ticks);
                return {
                  milkHoldActive: hold.active,
                  milkHoldUntilTick: hold.untilTick,
                  milkHoldRemainingTicks: hold.remainingTicks,
                };
              })(),
              antibioticScreenPositive: herd.antibioticScreenPositive === true,
              milkingsPerDay: herd.milkingsPerDay ?? 2,
              missedMilkings: herd.missedMilkings ?? 0,
              milkingsToday: herd.milkingsToday ?? 0,
              milkingQueued: herd.milkingQueued === true,
              lastMilkDay: herd.lastMilkDay ?? null,
              scc: herd.scc ?? 100,
              mastitis: herd.mastitis ?? 0,
              withdrawalTicksRemaining: checkLivestockSaleAllowed(
                herd.id,
                herd.treatments ?? [],
                state.clock.ticks,
              ).withdrawalTicksRemaining,
              parlorQualified: (state.labour?.workers ?? []).some(
                (worker) =>
                  worker.employed &&
                  operatorQualifiedForOperation(state, worker.id, 'milking'),
              ),
              ...(() => {
                const reference =
                  checkLivestockSaleAllowed(
                    herd.id,
                    herd.treatments ?? [],
                    state.clock.ticks,
                  ).withdrawalTicksRemaining > 0
                    ? 'manage_livestock action=treat'
                    : herd.antibioticScreenPositive === true
                      ? 'manage_livestock action=milk_screen'
                      : 'manage_workforce action=specialty';
                return validateRegisteredToolReference(reference).ok
                  ? { enablingTool: reference }
                  : {};
              })(),
            },
          };
        }
        return { state, code: 'VALIDATION_ERROR', data: { action } };
      },
    },
  },
];

/** Shared prerequisite note so native tool callers see animal care gates. */
const PREREQUISITE_NOTE =
  ' Requires an existing herd; structure/machine prerequisites are reported with an enablingTool on rejection.';

// @lat: [[livestock#Livestock and apiary#Lifecycle verbs and recovery]]
/** Shared animal care tool entries constant used across animal care calculations. */
export const animalCareToolEntries: readonly OrderedToolDefinition[] =
  animalCareEntries.map((entry) => ({
    ...entry,
    tool: {
      ...entry.tool,
      description: `${entry.tool.description}${PREREQUISITE_NOTE}`,
    },
  }));
