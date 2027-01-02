/** Agent tools for husbandry duties and animal life-and-death decisions. */
import { absoluteRunDay } from '../../core/calendar.ts';
import { uniform } from '../../core/rng.ts';
import {
  CULL_PRODUCT_BY_SPECIES,
  livestockProductLotAmounts,
  WOOL_CENTS_PER_LB,
  woolGradeForHerd,
  woolMoistureTaintForState,
} from '../../engine/animal-enterprises.ts';
import { buyerStandingBlock } from '../../engine/buyer-standing.ts';
import {
  ANTIBIOTIC_WITHDRAWAL_DAYS,
  calibratedPeakYieldKg,
  herdCullProductId,
} from '../../engine/calibrated-livestock.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  CARE_TASKS,
  careDutyCoverage,
  careStatus,
  careTaskClaimedThisTick,
  careTaskForReason,
  careTaskHoursForPhase,
  creditCareReserves,
  feedReserveDeficitKg,
  footTrimHandledThisDay,
  isCareTask,
  outstandingDisposalDeaths,
  recordCareTask,
  retireDeadIndividuals,
} from '../../engine/care.ts';
import { herdCareNeed } from '../../engine/care-need.ts';
import { findNeighbour } from '../../engine/community.ts';
import {
  BULK_TANK_CAPACITY_L,
  bulkTankCapacityLFor,
  bulkTankObservation,
  bulkTankOccupancyLitres,
  bulkTankServiceable,
  COOL_TANK_COST_CENTS,
  COOLER_SERVICE_COST_CENTS,
  carryMilkGateSnapshotToLots,
  consumeDairyIncidentTick,
  coolerForHerdWithTank,
  dailyMilkKg,
  dairyIncidentCleanupCostCents,
  deriveMilkComponents,
  type HerdCoolerState,
  MASTITIS_TREATMENT_BASELINE_SCC,
  milkComponentPricing,
  milkGrade,
  requiredCoolerCapacityCPerTick,
  servicedCoolerCapacityCPerTick,
  TANK_TEMP_TARGET_C,
} from '../../engine/dairy-operations.ts';
import { machineDelivered } from '../../engine/machinery.ts';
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
import { DEFAULT_CULL_WEIGHT_KG } from '../../engine/livestock-breeding.ts';
import {
  appendGeneticsRecord,
  cullClassForHerd,
  herdMeans,
  nextGeneticsRecordSequence,
  parseAnimalScope,
} from '../../engine/livestock-cohorts.ts';
import {
  CULL_CLASS_DISCOUNT,
  cullQuoteForHerdState,
  cullSettlementTicketId,
} from '../../engine/livestock-cull-quote.ts';
import { bcsTrend } from '../../engine/livestock-depth.ts';
import { vaccinateHerd } from '../../engine/livestock-disease.ts';
import {
  feedConversionAtWeight,
  resolvedHerdWeightKg,
  weanEligibility,
  weanedHeadPremiumCents,
  weanedSaleProductId,
} from '../../engine/livestock-growth.ts';
import {
  checkLivestockSaleAllowed,
  recordTreatment,
} from '../../engine/livestock-health.ts';
import {
  applyWoolClip,
  disposalClock,
  FOOTBATH_INTERVAL_DAYS,
  herdLamenessScoreForState,
  issueVetScriptForState,
  LATE_DISPOSAL_FINE_CENTS,
  recordFootbath,
  ruminantSpecies,
  shearReliefActive,
  sheepShearGate,
  stockWaterOutage,
  stockWaterOutageRemedy,
  treatmentProductRule,
  VET_VISIT_FEE_CENTS,
  vetScriptFor,
  youngStockAgeFor,
  youngStockWeightKg,
} from '../../engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import { mineralBalanceReport } from '../../engine/livestock-nutrition.ts';
import {
  applyLateSaleDiscountCents,
  beefCarcassGradeForHerd,
  calfCullGrade,
  dressingShareFor,
  meatChickenGrade,
  observedBroilerFeedConversion,
  sheepCarcassGradeForHerd,
  swineCarcassGradeForHerd,
} from '../../engine/livestock-processing.ts';
import {
  cullPriceCurve,
  isRationProduct,
  persistedRationOutputMultiplier,
  tmrTopDressActive,
} from '../../engine/livestock-ration.ts';
import { milkHoldStatus } from '../../engine/livestock-reportable.ts';
import { conditionScoreFromHealth } from '../../engine/livestock-reserves.ts';
import {
  livestockSaleEnablingTool,
  livestockSaleGate,
  procedureAdjustedSaleCents,
} from '../../engine/livestock-sale-gate.ts';
import {
  livestockWriteOffEntries,
  processedLotProvenance,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import {
  farmWelfare,
  herdWelfare,
  procedureSaleMultiplier,
  recordWelfareViolation,
  transportWelfare,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import { DISPOSAL_METHODS } from '../../engine/predation.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getReputationScore,
  recordSaleReputation,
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
import type { InventoryLotState } from '../../engine/state/storage-state.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import {
  appendInstructionAudit,
  nextAuditId,
  scoreWorkInstruction,
} from '../../engine/task-assignments.ts';
import { waterSystemStatus } from '../../engine/water-operations.ts';
import { weatherForRunDay, weatherForStateRead } from '../../engine/weather.ts';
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

/**
 * Paid close-out for `manage_dairy action=winterise_parlor`: drains and
 * heat-traces the parlor water line and fills winter-grade diesel, clearing
 * the `WATER_FROZEN` / `COLD_START_REFUSED` collect gates for the crop year.
 */
export const PARLOR_WINTERISE_COST_CENTS = 4_000;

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
  const crew = capacityResourcesForState(state).crew ?? 1;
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
    state: {
      ...state,
      livestock,
      ...(remaining <= 0
        ? {
            inventory: carryMilkGateSnapshotToLots(
              state.inventory,
              updatedHerd,
            ),
          }
        : {}),
    },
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
  onceKey?: string,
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
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    memo,
    entries,
    onceKey,
  );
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
    readonly settlementTicketId?: string;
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
            ...(movement.settlementTicketId === undefined
              ? {}
              : { settlementTicketId: movement.settlementTicketId }),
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
      description: `Perform a recorded duty of care: ${CARE_TASKS.join(', ')}. Dairy milking is produced by manage_livestock action:collect (parlor, milk lot and care), not by a record-only chore. Water care requires an operating water system and cannot top reserves beyond current-day need (1.5x during drought). Ventilation writes the herd airflow hours and move_herd can stamp a paddock. Records the ledger and credits feed/water reserves, applies its health effect and pays its published cost. The vet task is routine supportive care (+5 health); it does not diagnose, clear disease/quarantine or replace the scripted vet procedure (issue_vet_script then manage_livestock action=call_vet). Accepts optional instructionText scored into the instruction audit trail.`,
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
                : scope.error.code === 'DEADSTOCK_NOT_SALEABLE'
                  ? 'DEADSTOCK_NOT_SALEABLE'
                  : 'VALIDATION_ERROR',
            data: {
              herdId,
              ...scope.error.detail,
              ...(scope.error.code === 'DEADSTOCK_NOT_SALEABLE'
                ? {
                    enablingTool: livestockSaleEnablingTool(
                      'DEADSTOCK_NOT_SALEABLE',
                    ),
                    domainCode: 'DEADSTOCK_NOT_SALEABLE',
                  }
                : {}),
            },
          };
        }
        const rawTaskInput =
          stringArg(input, 'task') ||
          stringArg(input, 'action') ||
          stringArg(input, 'type') ||
          'inspect';
        // Accept published care-due reasons (`feed_reserve_empty`,
        // `pen_cleaning_due`, `inspection`, ...) as task aliases so a text-only
        // agent can pass a readiness reason straight back into the tool.
        const rawTask = isCareTask(rawTaskInput)
          ? rawTaskInput
          : (careTaskForReason(rawTaskInput) ?? rawTaskInput);
        if (!isCareTask(rawTask)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { task: rawTask },
          };
        }
        // Actual milking is the production path (parlor, milk lot, wage and
        // care), not a record-only chore: refuse the split so the care ledger
        // cannot show milked cows while no milk was collected.
        if (rawTask === 'milking' && herd.speciesId === 'dairy_cow') {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              herdId,
              task: rawTask,
              reason:
                'milking is produced by manage_livestock action:collect (parlor, milk lot and care); husbandry_task does not milk the herd',
              enablingTool: 'manage_livestock action:collect',
            },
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
        if (rawTask === 'ventilation') {
          const airflowHours = numberArg(input, 'airflowHours', 12);
          if (
            !Number.isFinite(airflowHours) ||
            airflowHours < 0 ||
            airflowHours > 24
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { airflowHours, range: [0, 24] },
            };
          }
        }
        if (rawTask === 'move_herd') {
          const requestedPaddockId = stringArg(input, 'paddockId');
          if (
            requestedPaddockId.length > 0 &&
            !(state.paddocks ?? []).some(
              (paddock) => paddock.id === requestedPaddockId,
            )
          ) {
            return {
              state,
              code: 'UNKNOWN_ID',
              data: { paddockId: requestedPaddockId },
            };
          }
        }
        const spec = CARE_TASK_SPECS[rawTask];
        // Disposal with nothing on the ground is a no-op: do not charge the
        // renderer, consume crew hours or record a care task for an empty yard.
        if (rawTask === 'dispose') {
          const pendingDeaths = outstandingDisposalDeaths(herd).length;
          const deadRows = (herd.individuals ?? []).filter(
            (animal) =>
              animal.status === 'dead' || animal.healthStatus === 'dead',
          ).length;
          if (pendingDeaths === 0 && deadRows === 0) {
            return {
              state,
              code: 'OK',
              data: {
                herdId,
                task: rawTask,
                label: spec.label,
                hours: 0,
                costCents: 0,
                healthDelta: 0,
                disposal: {
                  code: 'DISPOSAL_ROUTINE',
                  fineCents: 0,
                  daysSinceDeath: null,
                  method: 'none',
                  methodCents: 0,
                  outstandingCarcasses: 0,
                },
                note: 'no carcasses pending',
              },
            };
          }
        }
        // Cross-path hoof guard: any same-day trim via the routine procedure,
        // species chore, mustered session or foot_trim care claims the duty.
        if (
          rawTask === 'foot_trim' &&
          footTrimHandledThisDay(herd, state.clock)
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              herdId,
              task: rawTask,
              reason: 'hoof care already recorded today',
              enablingTool: 'manage_livestock action:hoof_trim',
            },
          };
        }
        // Shearing is an annual clip: refuse before charging when the flock is
        // already shorn this year (or the year's wool lot already exists).
        if (rawTask === 'shear' && herd.speciesId === 'sheep') {
          const shearGate = sheepShearGate(state, herdId, state.clock);
          if (shearGate !== null) {
            return {
              state,
              code: shearGate,
              data: { herdId, task: rawTask },
            };
          }
        }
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
        const claimedCrewHours = careTaskHoursForPhase(state, state.clock);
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
        const animal = context?.catalog?.animals.animals.find(
          (candidate) => candidate.id === herd.speciesId,
        );
        const feedNeedKg =
          rawTask === 'feed'
            ? (() => {
                const tMinC = weatherForStateRead({
                  seed:
                    typeof context?.seed === 'string'
                      ? context.seed
                      : (state.configId ?? 'farmbench'),
                  climate: state.climate,
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  events: state.events,
                })?.tMinC;
                return herdCareNeed(
                  state,
                  herd,
                  tMinC === undefined ? {} : { tMinC },
                ).feedKg;
              })()
            : undefined;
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
        if (rawTask === 'feed') {
          // A lot smaller than the day's feed deficit would stamp the care
          // ledger while the reserve stayed empty; gate before any cash moves.
          const deficitKg = feedReserveDeficitKg(state, herdId, {
            ...(animal === undefined
              ? {}
              : { dailyFeedKgPerHead: animal.daily_feed_kg_per_head }),
            ...(animal === undefined
              ? {}
              : { dailyWaterLPerHead: animal.daily_water_l_per_head }),
            ...(feedNeedKg === undefined ? {} : { feedNeedKg }),
          });
          const lot = state.inventory.find(
            (candidate) => candidate.id === feedLotId,
          );
          if (
            deficitKg > 0 &&
            (lot === undefined || lot.quantity + 1e-9 < deficitKg)
          ) {
            return {
              state,
              code: 'PREREQUISITE',
              data: {
                herdId,
                prerequisite: 'ration inventory lot covering the day feed need',
                feedDeficitKg: deficitKg,
                reason:
                  'ration lot does not cover the day feed need; buy_input first',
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
        next = creditCareReserves(next, herdId, rawTask, {
          ...(animal === undefined
            ? {}
            : { dailyFeedKgPerHead: animal.daily_feed_kg_per_head }),
          ...(animal === undefined
            ? {}
            : { dailyWaterLPerHead: animal.daily_water_l_per_head }),
          ...(feedLotId === '' ? {} : { inventoryLotId: feedLotId }),
          ...(feedNeedKg === undefined ? {} : { feedNeedKg }),
        });
        // Swine confinement chores mutate the persisted herd seam: a recorded
        // ventilation check writes the audible airflow hours the heat-intake
        // calculation consumes, and a herd-move record can stamp a paddock.
        if (rawTask === 'ventilation') {
          const airflowHours = numberArg(input, 'airflowHours', 12);
          next = {
            ...next,
            livestock: next.livestock.map((candidate) =>
              candidate.id === herdId
                ? { ...candidate, ventilationAirflowHours: airflowHours }
                : candidate,
            ),
          };
        }
        if (rawTask === 'move_herd') {
          const requestedPaddockId = stringArg(input, 'paddockId');
          if (requestedPaddockId.length > 0) {
            next = {
              ...next,
              livestock: next.livestock.map((candidate) =>
                candidate.id === herdId
                  ? { ...candidate, paddockId: requestedPaddockId }
                  : candidate,
              ),
            };
          }
        }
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
                      efficacy,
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
          const woolGrade = woolGradeForHerd(herd, state.clock, {
            moistureTaint: woolMoistureTaintForState(state, herd),
          });
          const clip = applyWoolClip(next, herdId, state.clock, {
            grade: woolGrade,
            priceCentsPerLb: WOOL_CENTS_PER_LB * gradeMultiplier(woolGrade),
          });
          if (clip.code !== 'OK') {
            return { state, code: clip.code, data: { herdId, task: rawTask } };
          }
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
              readonly outstandingCarcasses: number;
            }
          | undefined;
        if (rawTask === 'dispose') {
          const requestedMethod =
            stringArg(input, 'method') ||
            stringArg(input, 'disposalMethod') ||
            'render';
          const method =
            requestedMethod === 'renderer' ? 'render' : requestedMethod;
          if (
            method !== 'render' &&
            method !== 'compost' &&
            method !== 'bury'
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { method, allowed: ['render', 'compost', 'bury'] },
            };
          }
          const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
          // Durable movement stamps own clearance; the bounded care ring is not
          // allowed to resurrect an already-disposed carcass.
          const deathOrdinals = outstandingDisposalDeaths(herd).map(
            (death) => death.ordinal,
          );
          const clocked = disposalClock({
            deathOrdinals,
            disposeOrdinals: [],
            clockOrdinal,
            clockTicks: state.clock.ticks,
            healthPct: herd.healthPct,
            diseaseSeverity: herd.disease?.severity,
          });
          disposal = {
            code: clocked.code,
            fineCents: clocked.fineCents,
            daysSinceDeath: clocked.daysSinceDeath,
            method: requestedMethod,
            methodCents: 0,
            outstandingCarcasses: Math.max(0, deathOrdinals.length - 1),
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
          }
          // One shared fee table: the same DISPOSAL_METHODS price the
          // predation outlet charges per carcass.
          const feeCents = DISPOSAL_METHODS[method].costCents;
          disposal = { ...disposal, methodCents: feeCents };
          next = payCost(
            next,
            `Dead-stock disposal: ${method}`,
            feeCents,
            'losses',
          );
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
              candidate.id === herdId
                ? retireDeadIndividuals(candidate)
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
                  heatRelief: shearReliefActive(
                    next.livestock.find(
                      (candidate) => candidate.id === herdId,
                    ) ?? herd,
                    state.clock.yearIndex * 365 + state.clock.day,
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
      invoke: (initialState, args, context) => {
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
        // A blacklisted buyer is refused before any cull proceeds can settle.
        const cullBuyerBlock = buyerStandingBlock(state, 'livestock_buyer');
        if (cullBuyerBlock !== null) {
          return {
            state,
            code: cullBuyerBlock.code,
            data: {
              herdId,
              buyer: 'livestock_buyer',
              enablingTool: cullBuyerBlock.enablingTool,
            },
          };
        }
        const scope = parseAnimalScope(input, herd);
        if (scope.error !== undefined) {
          return {
            state,
            code:
              scope.error.code === 'ANIMAL_NOT_FOUND'
                ? 'ANIMAL_NOT_FOUND'
                : scope.error.code === 'DEADSTOCK_NOT_SALEABLE'
                  ? 'DEADSTOCK_NOT_SALEABLE'
                  : 'VALIDATION_ERROR',
            data: {
              herdId,
              ...scope.error.detail,
              ...(scope.error.code === 'DEADSTOCK_NOT_SALEABLE'
                ? {
                    enablingTool: livestockSaleEnablingTool(
                      'DEADSTOCK_NOT_SALEABLE',
                    ),
                    domainCode: 'DEADSTOCK_NOT_SALEABLE',
                  }
                : {}),
            },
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
        // Both public cull outlets reach the transport-welfare machine: a poor
        // journey docks the payout, records a violation and removes transport
        // mortality as deadstock, exactly like `manage_livestock action:sell`.
        const transportConditionValue =
          stringArgAny(input, 'transport', 'transportCondition') || 'standard';
        if (
          transportConditionValue !== 'standard' &&
          transportConditionValue !== 'careful' &&
          transportConditionValue !== 'poor'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              herdId,
              transportCondition: transportConditionValue,
              allowed: ['careful', 'standard', 'poor'],
            },
          };
        }
        const transportHours = numberArg(
          input,
          'transportHours',
          numberArg(input, 'hours', 4),
        );
        if (!Number.isFinite(transportHours) || transportHours < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { herdId, transportHours },
          };
        }
        const transport = transportWelfare({
          condition: transportConditionValue,
          hours: transportHours,
          head: headCount,
          welfareScore: herdWelfare(state, herd).score,
        });
        const mortalityHead = Math.min(
          transport.mortalityHead,
          Math.max(0, herd.head - headCount),
        );
        const settlementTicketId = cullSettlementTicketId(state, herd);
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
        const spentHenPriceCents = context?.catalog?.products.products.find(
          (product) => product.id === 'spent-hens',
        )?.base_price.amount_cents;
        const quoted = cullQuoteForHerdState(state, herd, {
          ...(scope.animalIds === undefined
            ? {}
            : { animalIds: scope.animalIds }),
          ...(context?.catalog?.genetics === undefined
            ? {}
            : { geneticsCatalog: context.catalog.genetics }),
          ...(typeof spentHenPriceCents === 'number' &&
          Number.isSafeInteger(spentHenPriceCents) &&
          spentHenPriceCents > 0
            ? { spentHenPriceCents }
            : {}),
        });
        const callerCullClass = stringArg(input, 'cullClass');
        const callerMonthsLate = numberArg(input, 'monthsLate', 0);
        const rejectedCullArgs: string[] = [];
        let cullClass = quoted.cullClass;
        let monthsLate = quoted.monthsLate;
        if (callerCullClass !== '') {
          const callerDiscount = CULL_CLASS_DISCOUNT[callerCullClass];
          const stateDiscount = CULL_CLASS_DISCOUNT[quoted.cullClass] ?? 1;
          if (callerDiscount === undefined || callerDiscount >= stateDiscount) {
            rejectedCullArgs.push('cullClass');
          } else {
            cullClass = callerCullClass;
          }
        }
        if (
          input['monthsLate'] !== undefined &&
          callerMonthsLate < quoted.monthsLate
        ) {
          rejectedCullArgs.push('monthsLate');
        } else if (callerMonthsLate > 0) {
          monthsLate = Math.max(monthsLate, callerMonthsLate);
        }
        const curve = cullPriceCurve({
          cullClass,
          basePriceCentsPerHead: Math.max(0, quoted.listedPriceCentsPerHead),
          monthsLate,
        });
        const catalogFloor =
          cullClass === 'spent_hen'
            ? typeof spentHenPriceCents === 'number' &&
              Number.isSafeInteger(spentHenPriceCents) &&
              spentHenPriceCents > 0
              ? spentHenPriceCents
              : 0
            : 0;
        const settledCullPrice =
          curve.cullClass === 'prime'
            ? quoted.listedPriceCentsPerHead
            : Math.max(curve.priceCentsPerHead, catalogFloor);
        const welfareMultiplier = welfarePremiumMultiplier(
          herdWelfare(state, herd).score,
        );
        const priceCentsPerHead = Math.round(
          procedureAdjustedSaleCents(
            settledCullPrice,
            procedureSaleMultiplier(herd.procedures, state.clock.day),
          ) * welfareMultiplier,
        );
        if (!Number.isSafeInteger(priceCentsPerHead) || priceCentsPerHead < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { priceCentsPerHead },
          };
        }
        // Match the processing outlets: a batch held past its market window
        // takes the same late-sale feed-waste dock on this outlet too.
        const lateSaleDock = applyLateSaleDiscountCents(
          priceCentsPerHead,
          gateResult.lateSaleFeedWaste === true,
        );
        const settledPriceCentsPerHead = lateSaleDock.netCents;
        const payoutCents = Math.round(
          settledPriceCentsPerHead * headCount * transport.payoutMultiplier,
        );
        const movementState = recordHerdMovementInState(removed.state, herdId, {
          kind: 'sale',
          head: headCount,
          note: 'economic cull',
          settlementTicketId,
          ...(removed.animalIds.length === 0
            ? {}
            : { animalIds: removed.animalIds.slice(0, 500) }),
        });
        // Transport mortality is real head leaving the herd, not a reported
        // number: remove it and stamp the same death movement the live-sale
        // outlet writes.
        let afterMortalityState = movementState;
        if (mortalityHead > 0) {
          const remainingHerd = movementState.livestock.find(
            (candidate) => candidate.id === herdId,
          );
          if (remainingHerd !== undefined) {
            const mortalityRemoval = removeHead(
              movementState,
              herdId,
              mortalityHead,
            );
            afterMortalityState = recordHerdMovementInState(
              mortalityRemoval.state,
              herdId,
              {
                kind: 'death',
                head: mortalityHead,
                note: 'transport mortality during live-animal sale',
              },
            );
          }
        }
        const preSaleState = transport.violation
          ? recordWelfareViolation(afterMortalityState, herdId)
          : afterMortalityState;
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
        const sold = recordSaleReputation(
          recordSale(
            genetics === undefined
              ? preSaleState
              : { ...preSaleState, genetics },
            payoutCents,
            `Cull ${herdId} x${headCount}`,
            removed.herdValueCents,
            settlementTicketId,
          ),
          'livestock_buyer',
          payoutCents,
        );
        const cullAssessment = cullClassForHerd(herd, {
          lamenessScore: herdLamenessScoreForState(state, herd),
        });
        return {
          state: sold,
          code: 'OK',
          data: {
            herdId,
            headCount,
            ...(gateResult.evasionFinePosted === true
              ? {
                  evasionFineCents: gateResult.evasionFineCents,
                  evasionFinePosted: true,
                }
              : {}),
            settlementTicketId,
            priceCentsPerHead: settledPriceCentsPerHead,
            ...(lateSaleDock.discountCents > 0
              ? {
                  lateSaleFeedWaste: true,
                  lateSaleDiscountCents: lateSaleDock.discountCents,
                }
              : {}),
            ...(priceDefaulted ? { priceSource: 'cull-value-default' } : {}),
            ignoredArgs: ignoredCullPriceArgs,
            ...(rejectedCullArgs.length === 0 ? {} : { rejectedCullArgs }),
            payoutCents,
            remainingHead: Math.max(0, herd.head - headCount),
            reason: stringArg(input, 'reason') || 'economic cull',
            // One state-derived class prices every outlet; a caller may only
            // self-report a MORE discounted class than the state quote.
            cullClass: curve.cullClass,
            cullClassReason: cullAssessment.reason,
            cullClassMultiplier: curve.multiplier,
            listedPriceCentsPerHead: quoted.listedPriceCentsPerHead,
            welfareMultiplier,
            ...(curve.cullClass === 'prime' && herd.speciesId === 'dairy_cow'
              ? {
                  cullWarning:
                    'culling a productive dairy cow: confirm the replacement pipeline',
                }
              : {}),
            transportCondition: transport.condition,
            transportHours: transport.hours,
            transportScore: transport.transportScore,
            transportShrinkPct: transport.shrinkPct,
            transportMortalityHead: mortalityHead,
            netHeadRemoved: headCount + mortalityHead,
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
        const weanedProductId = weanedSaleProductId(herd.speciesId, herd);
        const hasWeanedHead =
          Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0;
        const productId =
          requestedProduct.length > 0
            ? requestedProduct
            : hasWeanedHead && weanedProductId !== null
              ? weanedProductId
              : (herdCullProductId(herd) ??
                CULL_PRODUCT_BY_SPECIES[herd.speciesId] ??
                '');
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
          const youngStock = youngStockAgeFor(herd, state.clock);
          const weightKg = youngStockWeightKg(herd, youngStock);
          const weanGate = weanEligibility({
            speciesId: herd.speciesId,
            ageDays: youngStock.ageDays,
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
                : scope.error.code === 'DEADSTOCK_NOT_SALEABLE'
                  ? 'DEADSTOCK_NOT_SALEABLE'
                  : 'VALIDATION_ERROR',
            data: {
              herdId,
              ...scope.error.detail,
              ...(scope.error.code === 'DEADSTOCK_NOT_SALEABLE'
                ? {
                    enablingTool: livestockSaleEnablingTool(
                      'DEADSTOCK_NOT_SALEABLE',
                    ),
                    domainCode: 'DEADSTOCK_NOT_SALEABLE',
                  }
                : {}),
            },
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
        // When cohorts are persisted they are the per-head authority: the
        // head-weighted mean keeps newborn cohorts at their own low weight
        // instead of valuing them at the herd average (SW-18). The single
        // cohort fast path returns the herd's own average unchanged.
        const cohortMeanWeightKg =
          herd.cohorts === undefined || herd.cohorts.length === 0
            ? undefined
            : herdMeans(herd, herd.cohorts).avgWeightKg;
        // A graded feedlot carcass must rest on a weighed pen: without this
        // gate an unweighed herd mints a lot from the 500 kg cull default and
        // is priced off a fabricated weight. Checked before the readiness
        // gate so a missing measurement is not misreported as not_ready.
        const measuredWeightKg = cohortMeanWeightKg ?? herd.avgWeightKg;
        if (
          productId === 'graded-carcass' &&
          herd.speciesId === 'feedlot' &&
          !(measuredWeightKg !== undefined && measuredWeightKg > 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              herdId,
              productId,
              headCount,
              reason: 'carcass weight is unknown for this herd',
              enablingTool: 'manage_herd_work action=schedule kind=weigh',
            },
          };
        }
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
        const avgWeightKg =
          cohortMeanWeightKg ??
          resolvedHerdWeightKg(herd) ??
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
        const feedConversionRatio =
          observedBroilerFeedConversion(herd) ??
          feedConversionAtWeight(herd.speciesId, avgWeightKg);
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
                ? swineCarcassGradeForHerd(herd, { avgWeightKg })
                : productId === 'lamb'
                  ? sheepCarcassGradeForHerd(herd, {
                      lamenessScore: herdLamenessScoreForState(state, herd),
                    })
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
          procedureAdjustedSaleCents(
            amounts.valueCents,
            procedureSaleMultiplier(herd.procedures, state.clock.day),
          ),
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
            ...(gate.evasionFinePosted
              ? {
                  evasionFineCents: gate.evasionFineCents,
                  evasionFinePosted: true,
                }
              : {}),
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
        if (
          euthScope.animalIds !== undefined &&
          euthScope.animalIds.length !== headCount
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              herdId,
              headCount,
              selectedAnimalCount: euthScope.animalIds.length,
            },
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
        const removed = removeHead(
          paid,
          herdId,
          headCount,
          euthScope.animalIds,
        );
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
        if (
          rehomeScope.animalIds !== undefined &&
          rehomeScope.animalIds.length !== headCount
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              herdId,
              headCount,
              selectedAnimalCount: rehomeScope.animalIds.length,
            },
          };
        }
        // Rehome is a live-head exit: it must consume the same withdrawal,
        // quarantine and safety gate as sale, auction and cull so an ownership
        // transfer cannot launder a held animal.
        const gateResult = liveHeadSaleGateBlock(
          state,
          herd,
          rehomeScope.animalIds,
        );
        if (gateResult.block !== null) return gateResult.block;
        state = gateResult.state;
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
        const removed = removeHead(
          paid,
          herdId,
          headCount,
          rehomeScope.animalIds,
        );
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
            ...(gateResult.evasionFinePosted === true
              ? {
                  evasionFineCents: gateResult.evasionFineCents,
                  evasionFinePosted: true,
                }
              : {}),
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
        if (!ruminantSpecies(herd.speciesId)) {
          return {
            state,
            code: 'WRONG_SPECIES',
            data: { herdId, speciesId: herd.speciesId },
          };
        }
        const chemical =
          stringArgAny(input, 'chemical', 'product') || 'footbath-cu';
        if (chemical.length === 0 || chemical.length > 64) {
          return { state, code: 'VALIDATION_ERROR', data: { chemical } };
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
        const rotated =
          herd.parasiteProgramme?.footbathRotationId !== undefined &&
          herd.parasiteProgramme.footbathRotationId !== chemical;
        const paid = payCost(
          state,
          `Footbath: ${herdId}`,
          feeCents,
          'veterinary',
        );
        return {
          state: {
            ...paid,
            livestock: paid.livestock.map((candidate) => {
              if (candidate.id !== herdId) return candidate;
              const stamped = recordFootbath(candidate, state.clock);
              return {
                ...stamped,
                parasiteProgramme: {
                  ...(stamped.parasiteProgramme ?? {}),
                  footbathRotationId: chemical,
                },
              };
            }),
          },
          code: 'OK',
          data: {
            herdId,
            chemical,
            rotated,
            costCents: feeCents,
            lastFootbathYearIndex: state.clock.yearIndex,
            lastFootbathDay: state.clock.day,
            daysUntilRebath: FOOTBATH_INTERVAL_DAYS,
            footbathIntervalDays: FOOTBATH_INTERVAL_DAYS,
          },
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
      actions: [
        'bind_tank',
        'unbind_tank',
        'cool_tank',
        'service_cooler',
        'treat_mastitis',
        'clean_spill',
        'repair_fire',
        'winterise_parlor',
        'get_dairy_status',
      ],
      phase: 'M/A/E',
      description:
        'Bulk-tank cold chain and paid CIP: action=bind_tank (bind a delivered, serviceable bulk_tank machine to this herd as its cooler and 2,000 L volume gate), action=unbind_tank (clear the herd tank binding so the machine can be sold, leased-returned or replaced; a herd with no binding is refused), action=cool_tank (paid emergency cool-down to 3 C), action=service_cooler (paid cooler sized to ambient heat), action=treat_mastitis (one paid antibiotic course per phase: clears active mastitis cases and raised SCC, posts a withdrawal that blocks milk sale), action=clean_spill / action=repair_fire (one paid CIP per phase consuming persisted dairy spill/fire cleanliness debt with bounded residual history), action=winterise_parlor (paid drain/heat-trace of the parlor water line plus winter-grade fuel, clearing the WATER_FROZEN and COLD_START_REFUSED collect gates for the crop year), action=get_dairy_status (tank temperature, installed and required cooler capacity, graded dump share, bound machine). Ambient heat warms the tank every tick unless the cooler removes it.',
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
        if (action === 'winterise_parlor') {
          const parlor = state.machinery.machines.find(
            (candidate) =>
              candidate.equipmentId === 'milking_parlor' &&
              machineDelivered(
                candidate,
                state.clock.yearIndex,
                state.clock.day,
              ),
          );
          if (parlor === undefined) {
            return {
              state,
              code: 'PREREQUISITE',
              data: {
                herdId,
                prerequisite: 'milking_parlor',
                enablingTool: 'buy_machine',
              },
            };
          }
          if (
            parlor.winterisedYearIndex === state.clock.yearIndex &&
            parlor.winterDiesel === true
          ) {
            return {
              state,
              code: 'OK',
              data: {
                herdId,
                machineId: parlor.machineId,
                winterisedYearIndex: parlor.winterisedYearIndex,
                winterisedDay: parlor.winterisedDay,
                winterDiesel: true,
                costCents: 0,
                alreadyWinterised: true,
              },
            };
          }
          if (state.finance.cashCents < PARLOR_WINTERISE_COST_CENTS) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                herdId,
                requiredCents: PARLOR_WINTERISE_COST_CENTS,
              },
            };
          }
          const paid = payCost(
            state,
            `Parlor winterisation: ${parlor.machineId}`,
            PARLOR_WINTERISE_COST_CENTS,
            'repairs',
          );
          const machines = paid.machinery.machines.map((machine) => {
            if (machine.machineId !== parlor.machineId) return machine;
            const {
              coldStartFailedYearIndex: _coldYear,
              coldStartFailedDay: _coldDay,
              ...rest
            } = machine;
            void _coldYear;
            void _coldDay;
            return {
              ...rest,
              winterisedYearIndex: state.clock.yearIndex,
              winterisedDay: state.clock.day,
              winterDiesel: true,
            };
          });
          return {
            state: { ...paid, machinery: { machines } },
            code: 'OK',
            data: {
              herdId,
              machineId: parlor.machineId,
              winterisedYearIndex: state.clock.yearIndex,
              winterisedDay: state.clock.day,
              winterDiesel: true,
              costCents: PARLOR_WINTERISE_COST_CENTS,
            },
          };
        }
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
              capacityL: machine.milkCapacityL ?? BULK_TANK_CAPACITY_L,
              cooler,
            },
          };
        }
        if (action === 'unbind_tank') {
          if (herd.tankMachineId === undefined) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                herdId,
                reason: 'herd has no bulk tank bound',
                enablingTool: 'manage_dairy',
              },
            };
          }
          const previousMachineId = herd.tankMachineId;
          return {
            state: {
              ...state,
              livestock: state.livestock.map((candidate) => {
                if (candidate.id !== herdId) return candidate;
                const { tankMachineId: _cleared, ...rest } = candidate;
                return rest;
              }),
            },
            code: 'OK',
            data: {
              herdId,
              machineId: previousMachineId,
              unbind: true,
              enablingTool: 'sell_machine',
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
          const withdrawalTicks =
            treatmentProductRule('mastitis-antibiotic')
              ?.defaultWithdrawalTicks ??
            Math.round(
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
              ...(expectedKind === 'fire'
                ? {
                    inventory: stamped.inventory.map((lot) => {
                      if (
                        (lot as { readonly fireQuarantinedBy?: string })
                          .fireQuarantinedBy !== herdId
                      ) {
                        return lot;
                      }
                      const { fireQuarantinedBy: _fire, ...rest } =
                        lot as InventoryLotState & {
                          readonly fireQuarantinedBy?: string;
                        };
                      void _fire;
                      return { ...rest, quarantined: false };
                    }),
                  }
                : {
                    inventory: stamped.inventory.map((lot) => {
                      const spill = (
                        lot as {
                          readonly productSpill?: {
                            readonly sourceId?: string;
                            readonly quarantinedBefore?: boolean;
                          };
                        }
                      ).productSpill;
                      if (spill === undefined) return lot;
                      if (
                        herd.productSpillSourceId !== undefined &&
                        spill.sourceId !== herd.productSpillSourceId
                      ) {
                        return lot;
                      }
                      const { productSpill: _spill, ...rest } =
                        lot as InventoryLotState & {
                          readonly productSpill?: unknown;
                        };
                      void _spill;
                      return {
                        ...rest,
                        quarantined: spill.quarantinedBefore === true,
                      };
                    }),
                  }),
              livestock: stamped.livestock.map((candidate) => {
                if (candidate.id !== herdId) return candidate;
                const { productSpillSourceId: _spillSource, ...candidateRest } =
                  candidate;
                void _spillSource;
                return {
                  ...candidateRest,
                  incident: {
                    ...incident,
                    severityPoints: cleaned.residualSeverity,
                    history: cleaned.history,
                  },
                };
              }),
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
            data: dairyStatusData(state, herd, context),
          };
        }
        return { state, code: 'VALIDATION_ERROR', data: { action } };
      },
    },
  },
  {
    order: 94.6,
    tool: {
      name: 'get_dairy_status',
      domain: 'livestock',
      action: 'get_dairy_status',
      phase: '*',
      prerequisite: 'livestock',
      description:
        'Read-only bulk-tank cold chain status for one dairy herd in any phase: tank temperature, installed vs required cooler capacity, graded dump share, milk hold, SCC/mastitis, withdrawal and parlor qualification.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd =
          herdId.length > 0
            ? state.livestock.find(
                (candidate) =>
                  candidate.id === herdId &&
                  candidate.speciesId === 'dairy_cow',
              )
            : state.livestock.find(
                (candidate) => candidate.speciesId === 'dairy_cow',
              );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        return {
          state,
          code: 'OK',
          data: dairyStatusData(state, herd, context),
        };
      },
    },
  },
];

/** Shared bulk-tank/hold/withdrawal readout for `get_dairy_status`. */
function dairyStatusData(
  state: FarmState,
  herd: HerdState,
  context?: { readonly seed?: string },
): Record<string, unknown> {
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
  const hold = milkHoldStatus(herd, state.clock.ticks);
  const withdrawal = checkLivestockSaleAllowed(
    herd.id,
    herd.treatments ?? [],
    state.clock.ticks,
  );
  // The same component/SCC settlement multiplier and grade label the collect
  // and sale paths apply, published ahead of milking so the agent can see what
  // the next load is worth before collecting.
  const herdScc = herd.scc ?? 100;
  const predictedComponents = deriveMilkComponents({
    daysInMilk: herd.lactationDay ?? 0,
    scc: herdScc,
    mastitisCases: herd.mastitis ?? 0,
    ...(() => {
      const multiplier = persistedRationOutputMultiplier(
        herd.speciesId,
        herd.feedLot,
        herd.daysSinceBirth,
      );
      return multiplier === undefined
        ? {}
        : { rationOutputMultiplier: multiplier };
    })(),
    ...(tmrTopDressActive(herd, state.clock)
      ? { tmrTopDressActive: true }
      : {}),
  });
  const predictedPricing = milkComponentPricing({
    ...predictedComponents,
    scc: herdScc,
    ...(herd.antibioticScreenPositive === undefined
      ? {}
      : { antibioticScreenPositive: herd.antibioticScreenPositive }),
  });
  const predictedGrade = predictedPricing.rejected
    ? null
    : milkGrade({
        fatPct: predictedPricing.fatPct,
        proteinPct: predictedPricing.proteinPct,
        scc: herdScc,
      }).grade;
  const reference =
    withdrawal.withdrawalTicksRemaining > 0
      ? 'manage_livestock action=treat'
      : herd.antibioticScreenPositive === true
        ? 'manage_livestock action=milk_screen'
        : 'manage_workforce action=specialty';
  const tankCapacityL = bulkTankCapacityLFor(
    state.machinery.machines,
    herd.tankMachineId,
  );
  const tankUsedL = bulkTankOccupancyLitres({
    lots: state.inventory,
    herds: state.livestock,
  });
  return {
    herdId: herd.id,
    milkKgPerDay:
      Math.round(
        dailyMilkKg(
          {
            id: herd.id,
            daysInMilk: herd.lactationDay ?? 0,
            peakYieldKg: calibratedPeakYieldKg(),
            somaticCellCount: herd.scc ?? 100,
            mastitisCases: herd.mastitis ?? 0,
          },
          herd.milkingsPerDay ?? 2,
        ) * 1000,
      ) / 1000,
    tankMachineId: herd.tankMachineId ?? null,
    tankTempC,
    cooler,
    ambientC,
    requiredCapacityCPerTick,
    holdsTarget: cooler.capacityCPerTick >= requiredCapacityCPerTick,
    dumpShare: milkTank.dumpShare,
    bulkTankUsedL: tankUsedL,
    bulkTankCapacityL: tankCapacityL,
    headroomL: Math.max(0, Math.round((tankCapacityL - tankUsedL) * 100) / 100),
    milkHoldActive: hold.active,
    milkHoldUntilTick: hold.untilTick,
    milkHoldRemainingTicks: hold.remainingTicks,
    antibioticScreenPositive: herd.antibioticScreenPositive === true,
    milkingsPerDay: herd.milkingsPerDay ?? 2,
    missedMilkings: herd.missedMilkings ?? 0,
    milkingsToday: herd.milkingsToday ?? 0,
    milkingQueued: herd.milkingQueued === true,
    lastMilkDay: herd.lastMilkDay ?? null,
    scc: herd.scc ?? 100,
    mastitis: herd.mastitis ?? 0,
    milkFatPct: predictedPricing.fatPct,
    milkProteinPct: predictedPricing.proteinPct,
    componentMultiplier: predictedPricing.componentMultiplier,
    sccDiscount: predictedPricing.sccDiscount,
    netPriceMultiplier: predictedPricing.netMultiplier,
    milkGrade: predictedGrade,
    milkRejected: predictedPricing.rejected,
    withdrawalTicksRemaining: withdrawal.withdrawalTicksRemaining,
    parlorQualified: (state.labour?.workers ?? []).some(
      (worker) =>
        worker.employed &&
        operatorQualifiedForOperation(state, worker.id, 'milking'),
    ),
    ...(validateRegisteredToolReference(reference).ok
      ? { enablingTool: reference }
      : {}),
  };
}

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
