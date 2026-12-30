/** Advances worker availability and settles labor pay during each simulation tick. */
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { absoluteRunDay } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { advanceReproductionNight } from './advanced-reproduction.ts';
import {
  type ContractorBookingEffectInput,
  settleDueContractorBookings,
} from './coop-system.ts';
import { OVERDRAFT_DISTRESS_DAYS } from './credit.ts';
import { resignationRisk } from './crew-morale.ts';
import { advanceDelegationNight, ORG_OWNER_ID } from './delegation.ts';
import { advanceIncidentsNight } from './emergency-response.ts';
import { isFlowerCropId } from './flower-contract.ts';
import { advanceFlowerEnterpriseNight } from './flower-enterprise.ts';
import { advanceForageNight } from './forage.ts';
import { advanceGreenhouseNight } from './greenhouse-climate.ts';
import { advanceHerdWorkNight } from './herd-work.ts';
import type {
  WorkerIllnessState,
  WorkerInjuryState,
  WorkerState,
} from './labor.ts';
import {
  failedReviewWithholdingCents,
  fatigueGainForHours,
  flowerCutBookedHours,
  HOURS_PER_ORDER_PHASE_TICK,
  NIGHT_FATIGUE_RECOVERY_POINTS,
  OWNER_OPERATOR_BANDS,
  operatorHoursWorkedOnDay,
  ownerLaborCostCents,
  resetOperatorDailyHoursNight,
  settleWorkerPay,
  updateWorkerDay,
  workerAvailable,
} from './labor.ts';
import {
  advanceLabourComplianceNight,
  ppeStatus,
} from './labour-compliance.ts';
import {
  jobSatisfaction,
  PAYROLL_DEADLINE_DAYS,
  payrollDepositCents,
  payrollPenaltyCents,
  resolveNightEmergency,
  retentionOfferCents,
  type WorkersCompSeverity,
  workersCompClaimCents,
  workersCompFarmCostCents,
  workersCompPremiumCents,
} from './labour-management.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { advancePostharvestNight } from './postharvest.ts';
import { advanceHatcheryNight, advanceLayerProgramNight } from './poultry.ts';
import { advancePredationNight } from './predation.ts';
import { isSafetyCertified } from './safety.ts';
import {
  ergonomicInjuryRate,
  heatInjuryFactor,
  safetyIncidentRate,
} from './safety-system.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from './scheduler/capacity.ts';
import {
  advanceHerdIncidentsNight,
  advanceSpeciesChoresNight,
} from './species-husbandry.ts';
import type { FarmState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import {
  choreHoursByOperatorForState,
  rollWorkerReliabilityNight,
} from './task-assignments.ts';
import type { TickSystem } from './tick.ts';
import { advanceTransplantNight } from './transplants.ts';
import { advanceProcessingNight } from './value-added-processing.ts';
import { advanceWaterOpsNight } from './water-operations.ts';
import { burstActive } from './water-rights.ts';
import { weatherForStateRead } from './weather.ts';
import { advanceOwnerWellbeing } from './wellbeing-system.ts';
import {
  advanceWorkWindowNight,
  workWindowGateForOrder,
} from './work-windows.ts';
import { advanceWorkerPerformanceNight } from './worker-performance.ts';
import { dutyHoursForWorkerOnDay } from './workforce.ts';

/** Rolling morale target anchor for a newly hired worker. */
const STARTING_MORALE = 75;
/** Morale at or below this level can trigger a resignation. */
const QUIT_MORALE_FLOOR = 15;
/** Per-night resignation probability once morale is at the floor. */
const QUIT_PROBABILITY = 0.05;
/** Provisional wage floor used for morale pressure when no band is available. */
const PROVISIONAL_WAGE_FLOOR_CENTS = 1_500;
/** Extra fatigue charged per outstanding night chore at the next Night pass. */
const NIGHT_WORK_FATIGUE_PER_CHORE = 5;

function nightFatigueAfterRecovery(
  fatigue: number,
  exposureCount: number,
): number {
  const exposureDebit =
    exposureCount > 0 ? exposureCount * NIGHT_WORK_FATIGUE_PER_CHORE : 0;
  return Math.max(
    0,
    Math.min(100, fatigue + exposureDebit - NIGHT_FATIGUE_RECOVERY_POINTS),
  );
}

/** Published cap on one operator day, as a multiple of the worker's shift. */
export const DAILY_SHIFT_CAP_MULTIPLIER = 1.5;

/** One operator's bounded daily work/fatigue cycle at the Night close. */
export interface DailyLaborCycle {
  readonly worker: WorkerState;
  readonly fatigue: number;
  readonly overtimeHours: number;
  readonly overtimePremiumCents: number;
  readonly cappedHours: number;
  readonly excessHoursIgnored: number;
}

/** Owner day readout: used, remaining and the next-binding projection. */
export interface OwnerHoursStatus {
  readonly ownerHoursBudget: number;
  readonly ownerHoursUsed: number;
  readonly ownerHoursCap: number;
  readonly ownerOvertimeMultiplier: number;
  readonly ownerOvertimeHours: number;
  readonly remainingHours: number;
  readonly remainingSustainableHours: number;
  readonly projectedHoursAfterBinding: number;
}

/**
 * Publishes the owner's day in hours against the scheduler capacity read: remaining
 * hours and the next-binding projection, never a caller figure.
 */
export function ownerHoursStatusForState(state: FarmState): OwnerHoursStatus {
  const readout = ownerHoursForState(state);
  return {
    ...readout,
    remainingHours: Math.max(0, readout.ownerHoursCap - readout.ownerHoursUsed),
    remainingSustainableHours: Math.max(
      0,
      readout.ownerHoursBudget - readout.ownerHoursUsed,
    ),
    projectedHoursAfterBinding: ownerHoursAfterBinding(state),
  };
}

// @lat: [[community-welfare#Community and welfare#Owner work capacity]]
/**
 * Settles one whole operator day instead of isolated phase ticks, so the 8-hour
 * fatigue threshold and 1.5x overtime band are reachable; only the overtime premium
 * is added, since straight-time pay was already accrued.
 */
export function dailyLaborCycle(
  worker: WorkerState,
  bookedHours: number,
): DailyLaborCycle {
  if (!Number.isFinite(bookedHours) || bookedHours <= 0) {
    throw new RangeError('booked hours must be positive');
  }
  const cap = Math.max(0, worker.shiftHours * DAILY_SHIFT_CAP_MULTIPLIER);
  const cappedHours = Math.min(bookedHours, cap);
  const excessHoursIgnored = Math.max(0, bookedHours - cappedHours);
  const fatigue = Math.min(
    100,
    worker.fatigue + fatigueGainForHours(cappedHours),
  );
  const overtimeHours = Math.max(0, cappedHours - worker.shiftHours);
  const overtimePremiumCents = Math.round(
    overtimeHours *
      worker.hourlyWageCents *
      (OWNER_OPERATOR_BANDS.overtimeMultiplier - 1),
  );
  return {
    worker: {
      ...worker,
      fatigue,
      payAccruedCents: worker.payAccruedCents + overtimePremiumCents,
    },
    fatigue,
    overtimeHours,
    overtimePremiumCents,
    cappedHours,
    excessHoursIgnored,
  };
}

// @lat: [[livestock#Livestock and apiary#Apiary]]
export const BEE_CHORE_HOURS = {
  place: 1,
  feed: 1,
  water: 0.5,
  treat: 2,
  requeen: 1,
  split: 2,
  reposition: 2,
  harvest: 4,
  extraction: 3,
  clean_storage: 1,
} as const;

export type BeeChore = keyof typeof BEE_CHORE_HOURS;

export function beeChoreWorkerAvailable(
  state: FarmState,
  chore: BeeChore,
): boolean {
  return availableApiaryCrew(state, chore) > 0;
}

/**
 * Number of apiary hands available for a chore: one for an owner-only farm
 * (when the owner is rested), otherwise the employed workers who can work the
 * chore's hours. Purpose: apiary extraction throughput must scale with the
 * real crew, not a fixed farm default.
 */
export function availableApiaryCrew(
  state: FarmState,
  chore: BeeChore = 'harvest',
): number {
  const hours = BEE_CHORE_HOURS[chore];
  const workers = state.labour?.workers ?? [];
  if (workers.length === 0) {
    // Owner-only farm: mirror repair_machine and gate on persisted wellbeing.
    return (state.extendedSystems?.wellbeing?.fatigue ?? 0) < 90 ? 1 : 0;
  }
  return workers.filter((worker) => workerAvailable(worker, hours)).length;
}

/** Returns the worker's provisional stress input for job satisfaction. */
function workerStress(worker: WorkerState): number {
  let stress = worker.shiftHours > 10 ? 10 : 0;
  if (worker.injury !== undefined) stress += 20;
  return stress;
}

/** Whole days from a (year, day) stamp to a later (year, day) stamp. */
function daysBetweenStamps(
  fromYear: number,
  fromDay: number,
  toYear: number,
  toDay: number,
): number {
  return (toYear - fromYear) * 365 + (toDay - fromDay);
}

/** Rolls one injury hazard for a heavily scheduled worker. */
function rollInjury(
  state: FarmState,
  worker: WorkerState,
  hoursWorked: number,
  seed: string,
  day: number,
  yearIndex: number,
  heatFactor = 1,
): WorkerInjuryState | undefined {
  if (
    worker.injury !== undefined ||
    worker.illness !== undefined ||
    hoursWorked < 6
  ) {
    return undefined;
  }
  const certified = isSafetyCertified(worker.certifications ?? []);
  const ppeFactor = ppeStatus(state).factor;
  const serious = !certified && worker.fatigue > 60;
  const ergonomicRate = ergonomicInjuryRate(
    hoursWorked,
    worker.fatigue,
    ppeFactor,
    certified,
  );
  const ergonomicDraw = uniform(
    seed,
    'labor',
    day,
    rngPhaseCoordinate(yearIndex, 'night', 'ergonomic', worker.id),
    0,
  );
  if (ergonomicDraw < ergonomicRate) {
    return {
      kind: 'strain',
      severity: serious ? 'serious' : 'minor',
      daysRemaining: serious ? 4 : 2,
    };
  }

  if (hoursWorked < 8) return undefined;
  const rate =
    safetyIncidentRate(certified, 0.0002, worker.fatigue, ppeFactor) *
    heatFactor;
  const draw = uniform(
    seed,
    'labor',
    day,
    rngPhaseCoordinate(yearIndex, 'night', 'injury', worker.id),
    0,
  );
  if (draw >= rate) return undefined;
  const kinds: readonly WorkerInjuryState['kind'][] = [
    'sprain',
    'strain',
    'laceration',
    'heat_stress',
  ];
  const kind = kinds[day % kinds.length] ?? 'strain';
  return {
    kind,
    severity: serious ? 'serious' : 'minor',
    daysRemaining: serious ? 4 : 2,
  };
}

/**
 * Pure projected injury probability for one worker at a given workload.
 * Purpose: the readout and the Night roll share one formula so a pre-assignment
 * risk estimate is never a separate guess. Advisory projection only; the Night
 * roll remains the settlement authority.
 */
export function injuryRiskFor(
  state: FarmState,
  worker: WorkerState,
  hoursWorked: number,
  heatFactor = 1,
): number {
  if (worker.injury !== undefined || worker.illness !== undefined) return 0;
  const certified = isSafetyCertified(worker.certifications ?? []);
  const ppeFactor = ppeStatus(state).factor;
  const ergonomic = ergonomicInjuryRate(
    hoursWorked,
    worker.fatigue,
    ppeFactor,
    certified,
  );
  if (hoursWorked < 8) return Math.min(1, ergonomic);
  const incident =
    safetyIncidentRate(certified, 0.0002, worker.fatigue, ppeFactor) *
    heatFactor;
  return Math.min(1, ergonomic + (1 - ergonomic) * incident);
}

const WORKER_ILLNESS_DAILY_RISK = 0.003;
const WORKER_ILLNESS_MIN_DAYS = 2;
const WORKER_ILLNESS_DURATION_DAYS = 3;

/** Rolls a seeded short illness absence independently for each worker-night. */
function rollWorkerIllness(
  worker: WorkerState,
  seed: string,
  day: number,
  yearIndex: number,
): WorkerIllnessState | undefined {
  if (worker.illness !== undefined) return undefined;
  const draw = uniform(
    seed,
    'labor',
    day,
    rngPhaseCoordinate(yearIndex, 'night', 'worker-illness', worker.id),
    0,
  );
  if (draw >= WORKER_ILLNESS_DAILY_RISK) return undefined;
  const durationDraw = uniform(
    seed,
    'labor',
    day,
    rngPhaseCoordinate(
      yearIndex,
      'night',
      'worker-illness-duration',
      worker.id,
    ),
    0,
  );
  return {
    daysRemaining:
      WORKER_ILLNESS_MIN_DAYS +
      Math.floor(durationDraw * WORKER_ILLNESS_DURATION_DAYS),
  };
}

/**
 * Finance/event distress carried into the owner advance (0-100): same-tick signals
 * read state directly rather than same-night notices, which finance posts after
 * labour.
 */
function ownerDistress(state: FarmState, clock: FarmState['clock']): number {
  let distress = 0;
  if (state.finance.cashCents < 0) distress += 50;
  // Deep overdraft: persistent negative-cash days at the line limit. The
  // threshold is owned by the credit module (chunk 24); read, never reset.
  if ((state.finance.negativeCashDays ?? 0) >= OVERDRAFT_DISTRESS_DAYS) {
    distress += 10;
  }
  // A mandatory payment actually failed (lease/property-tax shortfall).
  if (state.finance.mandatoryPaymentFailure !== undefined) distress += 20;
  // A loan defaulted, or the balance sheet is insolvent.
  if (state.finance.defaultedLoanId !== undefined) distress += 20;
  if ((state.finance.insolventDays ?? 0) > 0) distress += 10;
  if ((state.labour?.payrollOverdueDays ?? 0) > 0) distress += 30;
  // The compounding late penalty actually posted (finance stamps the total).
  if ((state.labour?.payrollPenaltyAssessedCents ?? 0) > 0) distress += 10;
  for (const notice of state.notices) {
    if (notice.day !== clock.day) continue;
    if (notice.code === 'WORKER_INJURY') distress += 20;
    else if (notice.code === 'WORKER_QUIT') distress += 10;
    else if (notice.code === 'WORKER_COMP_CLAIM') distress += 10;
  }
  return Math.min(100, distress);
}

/** Advances operator workload even when no hired workers exist. */
function advanceOwnerWellbeingTick(
  state: FarmState,
  clock: FarmState['clock'],
  hoursByOperator: ReadonlyMap<string, number>,
): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return state;
  const distress = ownerDistress(state, clock);
  if (clock.phase !== 'night') {
    const addedHours = hoursByOperator.get(ORG_OWNER_ID) ?? 0;
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          ...wellbeing,
          ...(distress > 0 ? { distress } : {}),
          workedHoursToday: (wellbeing.workedHoursToday ?? 0) + addedHours,
        },
      },
    };
  }
  const hoursWorked = Math.max(
    0,
    Math.min(24, wellbeing.workedHoursToday ?? 0),
  );
  const advanced = advanceOwnerWellbeing(
    {
      fatigue: wellbeing.fatigue,
      sleepDebt: wellbeing.sleepDebt ?? 0,
      stress: wellbeing.stress,
      consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
    },
    { hoursWorked, restDay: hoursWorked < 0.5, distress },
  );
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...advanced,
        ...(distress > 0 ? { distress } : {}),
        workedHoursToday: 0,
      },
    },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-WELLBEING-${clock.yearIndex}-${clock.day}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'WELLBEING_STATUS',
        message: 'Operator workload status updated',
      },
    ],
  };
}
/** State-derived effect inputs available to a due contractor booking. */
function contractorBookingEffectInput(
  state: FarmState,
  crops?: CropCatalog,
  grainHandling?: GrainHandlingCatalog,
): ContractorBookingEffectInput {
  const spray = state.workOrders.find(
    (order) => order.effectData?.kind === 'spray_field',
  );
  // Plant/drill bookings are fulfilled only by a completed order bound to the
  // booking id; searching state-wide for any plant crop would let Night mint a
  // stand for an unrelated field. The binding is checked in coop-system.ts.
  return {
    ...(spray?.effectData?.kind === 'spray_field'
      ? {
          sprayProductId: spray.effectData.productId,
          sprayRateLPerAcre: spray.effectData.rateLPerAcre,
        }
      : {}),
    ...(crops === undefined ? {} : { crops }),
    ...(grainHandling === undefined ? {} : { grainHandling }),
  };
}

function resolvePersistedNightEmergencies(
  state: FarmState,
  clock: FarmState['clock'],
): FarmState {
  if (state.labourReserve === undefined) return state;
  const triggered: ('burst_pipe' | 'cooler_failure')[] = [];
  if (state.fields.some((field) => burstActive(field, clock))) {
    triggered.push('burst_pipe');
  }
  if (
    state.events.some(
      (event) =>
        event.eventId === 'cooler_failure' &&
        event.startTick <= clock.ticks &&
        clock.ticks < event.expiresAtTick,
    )
  ) {
    triggered.push('cooler_failure');
  }
  let next = state;
  for (const kind of triggered) {
    const noticeId = `NOTICE-NIGHT-EMERGENCY-${kind}-${clock.yearIndex}-${clock.day}`;
    if (next.notices.some((notice) => notice.id === noticeId)) continue;
    const outcome = resolveNightEmergency({
      kind,
      onCallHead: next.labourReserve?.onCallHead,
      bondCents: next.labourReserve?.bondCents,
    });
    next = {
      ...next,
      labourReserve: {
        ...next.labourReserve,
        bondCents: outcome.bondAfterCents,
        lastDrawYearIndex: clock.yearIndex,
        lastDrawDay: clock.day,
      },
      notices: [
        ...next.notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: outcome.covered
            ? 'NIGHT_EMERGENCY_COVERED'
            : 'NIGHT_EMERGENCY_UNCOVERED',
          message: `${kind}: ${outcome.note}`,
          enablingTool: 'resolve_night_emergency',
        },
      ],
    };
  }
  return next;
}

/** Runs the full set of nightly domain passes in canonical order. */
function runNightDomainPasses(
  state: FarmState,
  clock: FarmState['clock'],
  seed: string,
  delegationAdvanced = false,
  crops?: CropCatalog,
  grainHandling?: GrainHandlingCatalog,
): FarmState {
  let next = state;
  if (!delegationAdvanced) next = advanceDelegationNight(next, seed);
  next = rollWorkerReliabilityNight(next);
  next = advanceWorkerPerformanceNight(next);
  next = advanceIncidentsNight(next, clock);
  next = advanceReproductionNight(next, clock, seed);
  next = advanceProcessingNight(next, clock);
  next = advanceFlowerEnterpriseNight(next, clock);
  next = advancePostharvestNight(next, clock);
  next = advanceForageNight(next, clock, seed);
  next = advanceHatcheryNight(next, clock, seed);
  next = advanceLayerProgramNight(next, clock);
  next = advancePredationNight(next, seed, clock);
  next = advanceWorkWindowNight(next, clock, seed, {
    activeEvents: next.events,
    completedTick: clock.ticks,
  });
  next = advanceGreenhouseNight(next, clock, seed);
  next = advanceTransplantNight(next, clock, seed);
  next = advanceWaterOpsNight(next, clock, seed);
  next = advanceHerdWorkNight(next, clock, seed);
  next = advanceSpeciesChoresNight(next, clock);
  next = advanceHerdIncidentsNight(next, clock);
  next = settleDueContractorBookings(
    next,
    clock,
    seed,
    contractorBookingEffectInput(next, crops, grainHandling),
  );
  next = advanceLabourComplianceNight(next);
  next = resolvePersistedNightEmergencies(next, clock);
  return next;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
/** Catalog context needed by Night contractor field effects. */
export interface LaborSystemOptions {
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
}

/** Creates the daily workforce system that updates hours and settles night wages. */
export function createLaborSystem(
  options: LaborSystemOptions = {},
): TickSystem {
  return {
    name: 'labor',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed = systemSeed(context);
      const isNight = clock.phase === 'night';
      const nightWorkGate = isNight
        ? workWindowGateForOrder(state, 'night_work')
        : undefined;
      const nightWorkAllowed =
        nightWorkGate === undefined || nightWorkGate.code === 'OK';
      // Fatigue couples to real field hours: each active/paused order bound to the
      // operator counts ~2h per phase tick (provisional). `hoursByOperator` is the
      // whole-day view with chores; pay accrual uses the order-only map since `assign_task` priced the chore.
      const orderHoursByOperator = new Map<string, number>();
      for (const order of state.workOrders) {
        // A weather pause releases the operator's hand (the machine stays
        // reserved), so it must not accrue payable operator hours. Mirror the
        // scheduler's `orderHoldsOperator` authority here.
        if (
          (order.status === 'active' ||
            (order.status === 'paused_operator' &&
              order.pausedReason !== 'operator_no_show')) &&
          order.operatorId !== null &&
          order.operatorId !== 'CONTRACTOR'
        ) {
          const field = state.fields.find(
            (candidate) => candidate.id === order.fieldId,
          );
          const cropId = field?.cropStand?.cropId;
          const cutHours =
            cropId !== undefined &&
            isFlowerCropId(cropId) &&
            order.effectData?.kind === 'harvest_crop'
              ? flowerCutBookedHours(
                  cropId,
                  order.acres,
                  field?.cropStand?.biologicalYieldPerAcre ?? 0,
                )
              : 0;
          orderHoursByOperator.set(
            order.operatorId,
            (orderHoursByOperator.get(order.operatorId) ?? 0) +
              (cutHours > 0 ? cutHours : HOURS_PER_ORDER_PHASE_TICK),
          );
        }
      }
      const hoursByOperator = new Map(orderHoursByOperator);
      for (const [operatorId, hours] of choreHoursByOperatorForState(state)) {
        hoursByOperator.set(
          operatorId,
          (hoursByOperator.get(operatorId) ?? 0) + hours,
        );
      }
      if (state.labour === undefined) {
        // Owner-only farms skip the wage paths below (no hired hands), but at
        // night still advance every domain pass the hired-labour path runs.
        let alone = advanceOwnerWellbeingTick(state, clock, hoursByOperator);
        if (isNight) {
          // No delegation pass ran before this call on the owner-only path,
          // so let runNightDomainPasses run it (delegationAdvanced = false).
          alone = runNightDomainPasses(
            alone,
            clock,
            seed,
            false,
            options.crops,
          );
        } else {
          alone = advanceDelegationNight(alone, seed);
        }
        return isNight
          ? resetOperatorDailyHoursNight(
              alone,
              absoluteRunDay(clock.yearIndex, clock.day),
            )
          : alone;
      }
      // Delegation must close overdue critical tasks before payroll settles:
      // otherwise failed reviews still pay in full and no notice surfaces.
      const delegationNight =
        isNight && state.labour !== undefined
          ? advanceDelegationNight(state, seed)
          : state;
      const justFailedTaskIds = new Set(
        (delegationNight.taskAssignments ?? [])
          .filter(
            (task) =>
              task.status === 'failed' &&
              state.taskAssignments?.find((before) => before.id === task.id)
                ?.status !== 'failed',
          )
          .map((task) => task.id),
      );
      const reviewFailedState = {
        ...delegationNight,
        taskAssignments: (delegationNight.taskAssignments ?? []).filter(
          (task) => justFailedTaskIds.has(task.id),
        ),
      };
      // Completed standing duties are real worked hours. Derive them from the
      // persisted completion ledger rather than a phantom per-phase default so
      // pay follows chores actually performed.
      const dutyHoursByOperator = new Map<string, number>();
      if (isNight) {
        for (const worker of delegationNight.labour?.workers ?? []) {
          const hours = dutyHoursForWorkerOnDay(
            delegationNight,
            worker.id,
            clock.yearIndex,
            clock.day,
          );
          if (hours > 0) dutyHoursByOperator.set(worker.id, hours);
        }
      }
      let wagesPayable = state.labour.wagesPayableCents;
      let quits = 0;
      let injuries = 0;
      const notices = [...delegationNight.notices];
      const compClaims: {
        readonly workerId: string;
        readonly serious: boolean;
        readonly dailyWageCents: number;
        readonly daysLost: number;
        readonly covered: boolean;
      }[] = [];
      const delegationLabour = delegationNight.labour ?? state.labour;
      const recoveredNightExposureWorkerIds = new Set<string>();
      const workers = delegationLabour.workers.map((worker) => {
        if (worker.id === ORG_OWNER_ID) {
          return {
            ...worker,
            payAccruedCents: 0,
            lastSettledPayCents: ownerLaborCostCents(
              operatorHoursWorkedOnDay(
                state,
                worker.id,
                absoluteRunDay(clock.yearIndex, clock.day),
              ),
            ),
          };
        }
        if (!worker.employed) {
          return worker;
        }
        let injury = worker.injury;
        if (isNight && injury !== undefined) {
          const remaining = injury.daysRemaining - 1;
          injury =
            remaining <= 0
              ? undefined
              : { ...injury, daysRemaining: remaining };
        }
        let illness = worker.illness;
        if (isNight && illness !== undefined) {
          const remaining = illness.daysRemaining - 1;
          illness =
            remaining <= 0
              ? undefined
              : { ...illness, daysRemaining: remaining };
        }
        if (isNight && (worker.timeOffDays ?? 0) > 0) {
          const remaining = (worker.timeOffDays ?? 0) - 1;
          const recovered = updateWorkerDay(worker, {
            hoursWorked: 0,
            overtimeAllowed: false,
            overtimeMultiplier: 1,
          });
          const {
            injury: priorInjury,
            illness: priorIllness,
            ...rest
          } = recovered;
          void priorInjury;
          void priorIllness;
          return {
            ...rest,
            ...(injury === undefined ? {} : { injury }),
            ...(illness === undefined ? {} : { illness }),
            ...(remaining > 0 ? { timeOffDays: remaining } : {}),
            fatigue: nightFatigueAfterRecovery(
              worker.fatigue,
              nightWorkAllowed ? (worker.nightWorkExposure ?? 0) : 0,
            ),
            morale: Math.min(100, (worker.morale ?? STARTING_MORALE) + 5),
          };
        }
        // Work-order hours apply on interactive ticks. Duty completion records
        // are day-scoped, so account for their hours once at Night.
        const orderHours = isNight
          ? 0
          : (orderHoursByOperator.get(worker.id) ?? 0);
        const dutyHours = dutyHoursByOperator.get(worker.id) ?? 0;
        const rawHours = orderHours + dutyHours;
        const hoursWorked =
          injury === undefined && illness === undefined ? rawHours : 0;
        const bookedHours = Math.max(
          operatorHoursWorkedOnDay(
            state,
            worker.id,
            absoluteRunDay(clock.yearIndex, clock.day),
          ),
          rawHours,
        );
        const cycle =
          isNight &&
          injury === undefined &&
          illness === undefined &&
          bookedHours > 0
            ? dailyLaborCycle(worker, bookedHours)
            : undefined;
        const updated = updateWorkerDay(cycle?.worker ?? worker, {
          hoursWorked,
          overtimeAllowed: hoursWorked > worker.shiftHours,
          overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier,
        });
        const stress = workerStress(updated);
        const satisfaction = jobSatisfaction(
          updated,
          {
            fatigue: updated.fatigue,
            stress,
          },
          state.labour?.payrollOverdueDays ?? 0,
        );
        const wagePressure =
          (updated.hourlyWageCents < PROVISIONAL_WAGE_FLOOR_CENTS ? -20 : 0) +
          (updated.housing === 'none' ? -10 : 0);
        const target = Math.max(
          0,
          Math.min(100, satisfaction * 100 + wagePressure),
        );
        let morale = Math.round(
          (updated.morale ?? STARTING_MORALE) +
            (target - (updated.morale ?? STARTING_MORALE)) * 0.2,
        );
        morale = Math.max(0, Math.min(100, morale));

        // T11 injury hook: eligibility replays the day's worked hours from accrued pay
        // (the Night snapshot settles after this roll), so heavily scheduled hands face
        // the hazard. Roll, claim posting and snapshot stay Night-only per 24 §2.2; the QUIT lottery is untouched.
        const accruedHours =
          updated.hourlyWageCents > 0
            ? Math.min(24, updated.payAccruedCents / updated.hourlyWageCents)
            : 0;
        const approxDayHours =
          cycle !== undefined && cycle.cappedHours > 0
            ? cycle.cappedHours
            : accruedHours;
        const nightWeather = isNight
          ? weatherForStateRead({
              seed,
              climate: state.climate,
              yearIndex: clock.yearIndex,
              day: clock.day,
              events: state.events,
              tick: clock.ticks,
            })
          : undefined;
        const heatFactor =
          nightWeather === undefined
            ? 1
            : heatInjuryFactor(
                nightWeather.tMaxC,
                nightWeather.relativeHumidityPct,
              );
        const rolledInjury =
          isNight && injury === undefined && illness === undefined
            ? rollInjury(
                state,
                updated,
                approxDayHours,
                seed,
                clock.day,
                clock.yearIndex,
                heatFactor,
              )
            : undefined;
        if (rolledInjury !== undefined) {
          injury = rolledInjury;
          injuries += 1;
          notices.push({
            id: `NOTICE-INJURY-${worker.id}-${clock.yearIndex}-${clock.day}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'WORKER_INJURY',
            message: `${worker.id} injured (${rolledInjury.kind}); wages remain payable`,
          });
          // T11 comp-claim input: priced and posted in the Night snapshot
          // below, never from the reserve bond.
          const seam = state.workerSeams?.find(
            (entry) => entry.workerId === worker.id,
          );
          compClaims.push({
            workerId: worker.id,
            serious: rolledInjury.severity === 'serious',
            dailyWageCents: updated.hourlyWageCents * updated.shiftHours,
            daysLost: rolledInjury.daysRemaining,
            covered: seam?.workersCompCovered ?? true,
          });
        }
        const rolledIllness =
          isNight && injury === undefined && illness === undefined
            ? rollWorkerIllness(updated, seed, clock.day, clock.yearIndex)
            : undefined;
        if (rolledIllness !== undefined) {
          illness = rolledIllness;
          notices.push({
            id: `NOTICE-ILLNESS-${worker.id}-${clock.yearIndex}-${clock.day}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'WORKER_ILLNESS',
            message: `${worker.id} is temporarily ill; reassign scheduled work`,
          });
        }

        let employed = updated.employed;
        let resignedDay = updated.resignedDay;
        let resignedYearIndex = updated.resignedYearIndex;
        if (isNight && employed && morale <= QUIT_MORALE_FLOOR) {
          const draw = uniform(
            seed,
            'labor',
            clock.day,
            rngPhaseCoordinate(clock.yearIndex, 'night', 'quit', worker.id),
            0,
          );
          const quitProbability = Math.max(
            QUIT_PROBABILITY,
            resignationRisk(
              updated.fatigue,
              (state.labour?.payrollOverdueDays ?? 0) > 0,
            ),
          );
          if (draw < quitProbability) {
            employed = false;
            resignedDay = clock.day;
            resignedYearIndex = clock.yearIndex;
            quits += 1;
            notices.push({
              id: `NOTICE-QUIT-${worker.id}-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'WORKER_QUIT',
              message: `${worker.id} resigned; accrued wages remain payable`,
            });
          }
        }

        const {
          injury: priorInjury,
          illness: priorIllness,
          ...workerRest
        } = updated;
        void priorInjury;
        void priorIllness;
        // Night chores are a worker-side hazard: the next Night pass charges
        // extra fatigue once per outstanding exposure and burns one recovery
        // night. Owner capability tools never read this seam.
        const nightExposure = nightWorkAllowed
          ? (worker.nightWorkExposure ?? 0)
          : 0;
        const recoveryDays = worker.nightWorkRecoveryDays ?? 0;
        const recoveryDue = isNight && recoveryDays > 0;
        const remainingRecoveryDays = recoveryDue
          ? Math.max(0, recoveryDays - 1)
          : recoveryDays;
        if (recoveryDue && remainingRecoveryDays === 0) {
          recoveredNightExposureWorkerIds.add(worker.id);
        }
        const next: WorkerState = {
          ...workerRest,
          ...(isNight && employed
            ? {
                fatigue: nightFatigueAfterRecovery(
                  updated.fatigue,
                  nightExposure,
                ),
              }
            : {}),
          ...(recoveryDue
            ? { nightWorkRecoveryDays: remainingRecoveryDays }
            : {}),
          ...(recoveryDue && remainingRecoveryDays === 0
            ? { nightWorkExposure: 0 }
            : {}),
          morale,
          employed,
          ...(injury === undefined ? {} : { injury }),
          ...(illness === undefined ? {} : { illness }),
          ...(resignedDay === undefined ? {} : { resignedDay }),
          ...(resignedYearIndex === undefined ? {} : { resignedYearIndex }),
        };
        if (!isNight) {
          return next;
        }
        const failedPayCents = failedReviewWithholdingCents(
          reviewFailedState,
          next,
        );
        const settled = settleWorkerPay(
          next,
          failedPayCents > 0 ? failedPayCents : undefined,
        );
        wagesPayable += settled.amountCents;
        if (settled.notice !== undefined) {
          notices.push({
            id: uniqueNoticeId(
              `NOTICE-${settled.notice.code}-${worker.id}-${clock.yearIndex}-${clock.day}`,
              notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: settled.notice.code,
            message:
              `${worker.id}: ${settled.notice.withheldCents}c withheld on failed critical work; ` +
              `${settled.notice.enablingTool} releases the review hold`,
          });
        }
        return settled.worker;
      });

      const activeWorkers = workers.filter((worker) => worker.employed);
      const averageSatisfaction =
        activeWorkers.length === 0
          ? 1
          : Math.round(
              (activeWorkers.reduce((total, worker) => {
                const score = jobSatisfaction(
                  worker,
                  {
                    fatigue: worker.fatigue,
                    stress: workerStress(worker),
                  },
                  state.labour?.payrollOverdueDays ?? 0,
                );
                return total + score;
              }, 0) /
                activeWorkers.length) *
                1000,
            ) / 1000;

      const previousManagement = state.extendedSystems?.labourManagement;
      // T11 Night snapshot (Night-only per 24 §2.2): payroll deadline aging plus the
      // injury comp-claim hook. Wages accrue to wagesPayable; the late penalty is quoted
      // here, posted by finance; comp claims post to insurance/cash. The reserve bond is never touched (overtime draws only).
      let ledger = state.ledger;
      let financeCashCents = state.finance.cashCents;
      let compClaimsCents = 0;
      let payrollDueDay = state.labour.payrollDueDay;
      let payrollDueYearIndex = state.labour.payrollDueYearIndex;
      let payrollOverdueDays = state.labour.payrollOverdueDays ?? 0;
      if (isNight) {
        for (const claim of compClaims) {
          const severity: WorkersCompSeverity = claim.serious
            ? 'major'
            : 'minor';
          const claimCents = workersCompClaimCents(
            severity,
            claim.dailyWageCents,
            claim.daysLost,
          );
          const farmCostCents = workersCompFarmCostCents(
            claimCents,
            claim.covered,
          );
          if (farmCostCents > 0) {
            ledger = postLedgerEntry(
              ledger,
              clock,
              `Workers-comp claim ${claim.workerId} ${severity} (${claim.covered ? 'covered' : 'uncovered'})`,
              [
                {
                  accountId: 'insurance',
                  direction: 'debit',
                  amountCents: farmCostCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: farmCostCents,
                },
              ],
            );
            compClaimsCents += farmCostCents;
            notices.push({
              id: `NOTICE-COMP-${claim.workerId}-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'WORKER_COMP_CLAIM',
              message:
                `${claim.workerId} comp claim ${severity} ` +
                `(${claim.covered ? 'covered' : 'uncovered'}): ${farmCostCents}c`,
            });
          }
        }
        if (compClaimsCents > 0) {
          financeCashCents = accountBalanceCents(ledger, 'cash');
        }
        if (wagesPayable > 0) {
          if (
            payrollDueDay === undefined ||
            payrollDueYearIndex === undefined
          ) {
            payrollDueDay = clock.day;
            payrollDueYearIndex = clock.yearIndex;
          }
          payrollOverdueDays = Math.max(
            0,
            daysBetweenStamps(
              payrollDueYearIndex,
              payrollDueDay,
              clock.yearIndex,
              clock.day,
            ) - PAYROLL_DEADLINE_DAYS,
          );
        } else {
          payrollDueDay = undefined;
          payrollDueYearIndex = undefined;
          payrollOverdueDays = 0;
        }
      }
      // Notice-only payroll wall: finance owns the late-fee ledger posting,
      // so Night surfaces the unpaid bill without charging it twice.
      if (isNight && wagesPayable > 0) {
        const payrollNoticeId = `NOTICE-PAYROLL-NOW-${clock.yearIndex}-${clock.day}`;
        if (!notices.some((notice) => notice.id === payrollNoticeId)) {
          notices.push({
            id: uniqueNoticeId(payrollNoticeId, notices),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'PAYROLL_NOW',
            message: `Unpaid payroll ${wagesPayable}c is due; pay_payroll settles it`,
          });
        }
      }
      const payrollPenaltyQuoteCents = payrollPenaltyCents(
        wagesPayable,
        payrollOverdueDays,
      );
      // Payroll settles only through the pay_payroll tool
      // (tools/registry/labor-payroll.ts): the Night tick ages the bill past the
      // deadline and quotes (never posts) the compounding fine; cash falls only when paid.
      const labourManagement =
        previousManagement === undefined
          ? undefined
          : {
              workers: workers.length,
              satisfaction: averageSatisfaction,
              retentionOfferCents: retentionOfferCents(
                wagesPayable,
                wagesPayable,
              ),
              payrollDepositCents: payrollDepositCents(wagesPayable, 1),
              quits,
              injuries,
              lastUpdateYearIndex: clock.yearIndex,
              lastUpdateDay: clock.day,
              payrollOverdueDays,
              payrollPenaltyCents: payrollPenaltyQuoteCents,
              compPremiumCents: workersCompPremiumCents(wagesPayable),
              compClaimsCents,
            };

      const clearedSeams =
        recoveredNightExposureWorkerIds.size === 0 ||
        delegationNight.workerSeams === undefined
          ? undefined
          : delegationNight.workerSeams.map((seam) =>
              recoveredNightExposureWorkerIds.has(seam.workerId) &&
              (seam.nightExposureCount ?? 0) > 0
                ? { ...seam, nightExposureCount: 0 }
                : seam,
            );
      let next: FarmState = {
        ...delegationNight,
        ...(clearedSeams === undefined ? {} : { workerSeams: clearedSeams }),
        labour: {
          workers,
          wagesPayableCents: wagesPayable,
          ...(payrollDueDay === undefined ? {} : { payrollDueDay }),
          ...(payrollDueYearIndex === undefined ? {} : { payrollDueYearIndex }),
          payrollOverdueDays,
          ...(state.labour.payrollPenaltyAssessedCents === undefined
            ? {}
            : {
                payrollPenaltyAssessedCents:
                  state.labour.payrollPenaltyAssessedCents,
              }),
        },
        ...(compClaimsCents === 0
          ? {}
          : {
              ledger,
              finance: { ...state.finance, cashCents: financeCashCents },
            }),
        ...(labourManagement === undefined
          ? {}
          : {
              extendedSystems: {
                ...(delegationNight.extendedSystems ?? state.extendedSystems),
                labourManagement,
              },
            }),
        notices,
      };
      next = advanceOwnerWellbeingTick(next, clock, hoursByOperator);
      if (isNight) {
        next = runNightDomainPasses(
          next,
          clock,
          seed,
          isNight,
          options.crops,
          options.grainHandling,
        );
      }
      if (isNight) {
        next = resetOperatorDailyHoursNight(
          next,
          absoluteRunDay(clock.yearIndex, clock.day),
        );
      }
      return next;
    },
  };
}
