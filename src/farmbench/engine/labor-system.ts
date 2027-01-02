/** Advances worker availability and settles labor pay during each simulation tick. */
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { absoluteRunDay } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { advanceReproductionNight } from './advanced-reproduction.ts';
import { unionRepPayrollGraceDays } from './consultation.ts';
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
import { pruneHarvestLogisticsNight } from './harvest-logistics.ts';
import { ageHealthProgrammeTasksNight } from './herd-health-programme.ts';
import { advanceHerdWorkNight } from './herd-work.ts';
import type {
  WorkerIllnessState,
  WorkerInjuryState,
  WorkerState,
} from './labor.ts';
import {
  failedReviewWithholdingCents,
  failedStagedReviewWithholdingCents,
  fatigueGainForHours,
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
import { settleNightEmergency } from './labour-emergency.ts';
import {
  jobSatisfaction,
  PAYROLL_DEADLINE_DAYS,
  payrollPenaltyCents,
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
  ERGONOMIC_HOURS_THRESHOLD,
  ergonomicInjuryRate,
  heatInjuryFactor,
  safetyIncidentRate,
} from './safety-system.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from './scheduler/capacity.ts';
import { pruneExpiredAmendments } from './soil-amendments.ts';
import {
  advanceHerdIncidentsNight,
  advanceSpeciesChoresNight,
} from './species-husbandry.ts';
import type { FarmState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import {
  choreHoursByOperatorForState,
  choreHoursForWorkerOnDay,
  rollWorkerReliabilityNight,
  upsertWorkerSeam,
} from './task-assignments.ts';
import type { TickSystem } from './tick.ts';
import { advanceTransplantNight } from './transplants.ts';
import { advanceProcessingNight } from './value-added-processing.ts';
import { advanceWaterOpsNight } from './water-operations.ts';
import { burstActive } from './water-rights.ts';
import { weatherForStateRead } from './weather.ts';
import { advanceOwnerWellbeing } from './wellbeing-system.ts';
import { workWindowGateForOrder } from './work-windows.ts';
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
/** Base Night injury hazard for an eight-hour flat-rate shift before mitigation. */
const NIGHT_INJURY_BASE_RATE = 0.01;

/**
 * Night fatigue after recovery. Purpose: an ordinary eight-hour-or-shorter day
 * sheds the full published recovery, while overtime hours reduce it linearly
 * so a hand booked at the 1.5x daily cap cannot sit at a fixed point below the
 * 90-point availability cutoff in `workerAvailable`.
 */
function nightFatigueAfterRecovery(
  fatigue: number,
  exposureCount: number,
  bookedHours = 0,
): number {
  const exposureDebit =
    exposureCount > 0 ? exposureCount * NIGHT_WORK_FATIGUE_PER_CHORE : 0;
  const overtimeHours = Math.max(0, bookedHours - 8);
  const recovery =
    NIGHT_FATIGUE_RECOVERY_POINTS * Math.max(0, 1 - overtimeHours / 8);
  return Math.max(0, Math.min(100, fatigue + exposureDebit - recovery));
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

/** Chosen qualified resource for one direct-charge bee chore. */
export interface BeeChoreBinding {
  readonly workerId: string;
  readonly hours: number;
  readonly owner: boolean;
}

/**
 * True when one qualified worker (or the owner on an owner-only farm) has
 * available daily hours for this chore. Purpose: a bee chore binds real
 * capacity instead of letting one free hand take unlimited same-phase work.
 * Owner: engine/labor-system.ts. Sync: reads the same worker seam the
 * scheduler uses (`choreHoursToday`) and the owner `workedHoursToday` seam.
 */
export function beeChoreCrewAvailable(
  state: FarmState,
  chore: BeeChore,
): boolean {
  const hours = BEE_CHORE_HOURS[chore];
  const workers = state.labour?.workers ?? [];
  if (workers.length === 0) return ownerBeeChoreAvailable(state, hours);
  return workers.some((worker) =>
    workerHasBeeChoreCapacity(state, worker, hours),
  );
}

/** True when the worker is fit and still has shift hours for this chore. */
function workerHasBeeChoreCapacity(
  state: FarmState,
  worker: WorkerState,
  hours: number,
): boolean {
  if (!workerAvailable(worker, hours)) return false;
  const absoluteDay = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  const bookedToday =
    operatorHoursWorkedOnDay(state, worker.id, absoluteDay) +
    choreHoursForWorkerOnDay(
      state,
      worker.id,
      state.clock.yearIndex,
      state.clock.day,
    );
  return bookedToday + hours <= worker.shiftHours;
}

/** Owner-only daily hour check shared by bee chore availability and binding. */
function ownerBeeChoreAvailable(state: FarmState, hours: number): boolean {
  const wellbeing = state.extendedSystems?.wellbeing;
  const fatigue = wellbeing?.fatigue ?? 0;
  const worked = wellbeing?.workedHoursToday ?? 0;
  return fatigue < 90 && worked + hours <= OWNER_OPERATOR_BANDS.maxHoursPerDay;
}

/** Selects the worker (or owner) that will take one bee chore. */
export function selectBeeChoreWorker(
  state: FarmState,
  chore: BeeChore,
): BeeChoreBinding | undefined {
  const hours = BEE_CHORE_HOURS[chore];
  const workers = state.labour?.workers ?? [];
  if (workers.length === 0) {
    return ownerBeeChoreAvailable(state, hours)
      ? { workerId: ORG_OWNER_ID, hours, owner: true }
      : undefined;
  }
  const chosen = workers.find((worker) =>
    workerHasBeeChoreCapacity(state, worker, hours),
  );
  return chosen === undefined
    ? undefined
    : { workerId: chosen.id, hours, owner: false };
}

/** Persists the chore's hours against the selected worker's or owner's day. */
export function recordBeeChoreHours(
  state: FarmState,
  binding: BeeChoreBinding,
): FarmState {
  if (binding.owner) {
    const wellbeing = state.extendedSystems?.wellbeing;
    if (wellbeing === undefined) return state;
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          ...wellbeing,
          workedHoursToday: (wellbeing.workedHoursToday ?? 0) + binding.hours,
        },
      },
    };
  }
  const absoluteDay = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  const seams = state.workerSeams ?? [];
  const prior = seams.find(
    (entry) =>
      entry.workerId === binding.workerId &&
      entry.choreHoursTodayDay === absoluteDay,
  );
  return upsertWorkerSeam(state, {
    workerId: binding.workerId,
    choreHoursTodayDay: absoluteDay,
    choreHoursToday: Math.min(
      24,
      (prior?.choreHoursToday ?? 0) + binding.hours,
    ),
  });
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

/** Hours of animal-handling work before strain risk starts accruing. */
export const ANIMAL_HANDLING_INJURY_HOURS_THRESHOLD = 4;

/** Rolls one injury hazard for a heavily scheduled worker. */
export function rollInjury(
  state: FarmState,
  worker: WorkerState,
  hoursWorked: number,
  seed: string,
  day: number,
  yearIndex: number,
  heatFactor = 1,
  animalHandlingHours = 0,
): WorkerInjuryState | undefined {
  const animalHandling = animalHandlingHours > 0;
  const hoursThreshold = animalHandling
    ? ANIMAL_HANDLING_INJURY_HOURS_THRESHOLD
    : ERGONOMIC_HOURS_THRESHOLD;
  if (
    worker.injury !== undefined ||
    worker.illness !== undefined ||
    hoursWorked < hoursThreshold
  ) {
    return undefined;
  }
  const certified = isSafetyCertified(worker.certifications ?? []);
  const ppeFactor = ppeStatus(state).factor;
  const serious = !certified && worker.fatigue > 60;
  const ergonomicRate =
    ergonomicInjuryRate(
      hoursWorked,
      worker.fatigue,
      ppeFactor,
      certified,
      hoursThreshold,
    ) * Math.max(1, heatFactor);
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
    safetyIncidentRate(
      certified,
      NIGHT_INJURY_BASE_RATE,
      worker.fatigue,
      ppeFactor,
    ) * heatFactor;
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
  const ergonomic =
    ergonomicInjuryRate(hoursWorked, worker.fatigue, ppeFactor, certified) *
    Math.max(1, heatFactor);
  if (hoursWorked < 8) return Math.min(1, ergonomic);
  const incident =
    safetyIncidentRate(
      certified,
      NIGHT_INJURY_BASE_RATE,
      worker.fatigue,
      ppeFactor,
    ) * heatFactor;
  return Math.min(1, ergonomic + (1 - ergonomic) * incident);
}

const WORKER_ILLNESS_DAILY_RISK = 0.003;
const WORKER_ILLNESS_MIN_DAYS = 2;
const WORKER_ILLNESS_DURATION_DAYS = 3;

/** Rolls a seeded short illness absence independently for each worker-night. */
export function rollWorkerIllness(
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
  seed?: string,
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
  // Night-phase work orders are real owner hours too: the day accrual only
  // runs in the morning/afternoon/evening phases, so the Night tick must fold
  // its own `hoursByOperator` entry in before the daily total is reset.
  const nightTickHours = Math.max(0, hoursByOperator.get(ORG_OWNER_ID) ?? 0);
  // Hours that did not fit today's 24-hour cap (a capital build's deferred
  // owner hours) are worked off on this Night charge exactly once.
  const deferredHours = Math.max(0, wellbeing.deferredOwnerHours ?? 0);
  const hoursWorked = Math.max(
    0,
    Math.min(
      24,
      (wellbeing.workedHoursToday ?? 0) + nightTickHours + deferredHours,
    ),
  );
  // Hours physically worked in the Night band carry the night-work debit.
  const nightHours = Math.max(0, Math.min(24, nightTickHours + deferredHours));
  const advanced = advanceOwnerWellbeing(
    {
      fatigue: wellbeing.fatigue,
      sleepDebt: wellbeing.sleepDebt ?? 0,
      stress: wellbeing.stress,
      consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
    },
    { hoursWorked, nightHours, restDay: hoursWorked < 0.5, distress },
  );
  const ownerInjury = rollOwnerInjury(state, clock, hoursWorked, seed);
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...advanced,
        ...(ownerInjury === undefined
          ? {}
          : { fatigue: Math.min(100, Math.max(advanced.fatigue, 90)) }),
        ...(distress > 0 ? { distress } : {}),
        workedHoursToday: 0,
        ...(deferredHours > 0 ? { deferredOwnerHours: 0 } : {}),
      },
    },
    notices: [
      ...state.notices,
      ...(ownerInjury === undefined
        ? []
        : [
            {
              id: uniqueNoticeId(
                `NOTICE-OWNER-INJURY-${clock.yearIndex}-${clock.day}`,
                state.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'OWNER_INJURY',
              message: `Owner injured (${ownerInjury.kind}); fatigue is ${Math.min(100, Math.max(advanced.fatigue, 90))}`,
            },
          ]),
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

/**
 * Pure projected injury hazard for the owner running a field-work day. The
 * owner is not in `state.labour.workers`, so the same PPE, certification and
 * heat terms the hired-hand roll uses must be evaluated here instead of
 * silently disappearing for an owner-operated farm.
 */
export function ownerInjuryRiskFor(
  state: FarmState,
  hoursWorked: number,
  heatFactor = 1,
): number {
  if (hoursWorked < 6) return 0;
  const ownerWorker = state.labour?.workers.find(
    (worker) => worker.id === ORG_OWNER_ID,
  );
  const certified = isSafetyCertified(ownerWorker?.certifications ?? []);
  const fatigue =
    ownerWorker?.fatigue !== undefined
      ? ownerWorker.fatigue
      : (state.extendedSystems?.wellbeing?.fatigue ?? 0);
  const ppeFactor = ppeStatus(state).factor;
  return Math.min(
    1,
    safetyIncidentRate(certified, NIGHT_INJURY_BASE_RATE, fatigue, ppeFactor) *
      Math.max(1, heatFactor),
  );
}

/** Night owner-injury roll, mirroring the hired-hand safety terms. */
function rollOwnerInjury(
  state: FarmState,
  clock: FarmState['clock'],
  hoursWorked: number,
  seed: string | undefined,
): WorkerInjuryState | undefined {
  if (seed === undefined || hoursWorked < 6) return undefined;
  const sprayed = state.workOrders.some(
    (order) => order.operatorId === ORG_OWNER_ID && order.operation === 'spray',
  );
  if (!sprayed) return undefined;
  const weather = weatherForStateRead({
    seed,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
    events: state.events,
    tick: clock.ticks,
  });
  const heatFactor =
    weather === undefined
      ? 1
      : heatInjuryFactor(weather.tMaxC, weather.relativeHumidityPct);
  const risk = ownerInjuryRiskFor(state, hoursWorked, heatFactor);
  const draw = uniform(
    seed,
    'labor',
    clock.day,
    rngPhaseCoordinate(clock.yearIndex, 'night', 'owner-injury', ORG_OWNER_ID),
    0,
  );
  if (draw >= risk) return undefined;
  return {
    kind: 'heat_stress',
    severity: 'minor',
    daysRemaining: 2,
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
    // One shared settlement path: covered draws post the overtime from the
    // bond and uncovered ones apply the published loss; the shared once-key
    // stops the daytime tool from resolving the same emergency again.
    next = settleNightEmergency(next, { kind }).state;
  }
  return next;
}

/** Shared inputs for one labor Night domain pass. */
export interface LaborNightPassContext {
  readonly clock: FarmState['clock'];
  readonly seed: string;
  readonly delegationAdvanced: boolean;
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
}

/** One ordered Night domain pass: a stable id plus its state-to-state run. */
export interface LaborNightPass {
  readonly id: string;
  readonly run: (state: FarmState, context: LaborNightPassContext) => FarmState;
}

/**
 * Ordered Night domain passes (delegation first, then the fixed tail). The
 * composer iterates this list and a unit test pins the ids so a silent reorder
 * fails loudly; order is ledger-posting order and therefore hash order.
 */
export const LABOR_NIGHT_PASSES: readonly LaborNightPass[] = [
  {
    id: 'delegation',
    run: (state, context) =>
      context.delegationAdvanced
        ? state
        : advanceDelegationNight(state, context.seed),
  },
  {
    id: 'workerReliability',
    run: (state) => rollWorkerReliabilityNight(state),
  },
  {
    id: 'workerPerformance',
    run: (state) => advanceWorkerPerformanceNight(state),
  },
  {
    id: 'incidents',
    run: (state, context) => advanceIncidentsNight(state, context.clock),
  },
  {
    id: 'reproduction',
    run: (state, context) =>
      advanceReproductionNight(state, context.clock, context.seed),
  },
  {
    id: 'processing',
    run: (state, context) => advanceProcessingNight(state, context.clock),
  },
  {
    id: 'flowerEnterprise',
    run: (state, context) => advanceFlowerEnterpriseNight(state, context.clock),
  },
  {
    id: 'postharvest',
    run: (state, context) => advancePostharvestNight(state, context.clock),
  },
  {
    id: 'forage',
    run: (state, context) =>
      advanceForageNight(state, context.clock, context.seed),
  },
  {
    id: 'hatchery',
    run: (state, context) =>
      advanceHatcheryNight(state, context.clock, context.seed),
  },
  {
    id: 'layerProgram',
    run: (state, context) => advanceLayerProgramNight(state, context.clock),
  },
  {
    id: 'predation',
    run: (state, context) =>
      advancePredationNight(state, context.seed, context.clock),
  },
  {
    id: 'greenhouse',
    run: (state, context) =>
      advanceGreenhouseNight(state, context.clock, context.seed),
  },
  {
    id: 'transplant',
    run: (state, context) =>
      advanceTransplantNight(state, context.clock, context.seed),
  },
  {
    id: 'waterOps',
    run: (state, context) =>
      advanceWaterOpsNight(state, context.clock, context.seed),
  },
  {
    id: 'herdWork',
    run: (state, context) =>
      advanceHerdWorkNight(state, context.clock, context.seed),
  },
  {
    id: 'healthProgramme',
    run: (state, context) => ageHealthProgrammeTasksNight(state, context.clock),
  },
  {
    id: 'speciesChores',
    run: (state, context) => advanceSpeciesChoresNight(state, context.clock),
  },
  {
    id: 'herdIncidents',
    run: (state, context) => advanceHerdIncidentsNight(state, context.clock),
  },
  {
    id: 'contractorBookings',
    run: (state, context) =>
      settleDueContractorBookings(
        state,
        context.clock,
        context.seed,
        contractorBookingEffectInput(
          state,
          context.crops,
          context.grainHandling,
        ),
      ),
  },
  {
    id: 'harvestLogistics',
    run: (state, context) =>
      pruneHarvestLogisticsNight(
        state,
        context.clock.yearIndex,
        context.clock.day,
      ),
  },
  {
    id: 'soilAmendments',
    run: (state, context) => pruneExpiredAmendments(state, context.clock),
  },
  {
    id: 'labourCompliance',
    run: (state) => advanceLabourComplianceNight(state),
  },
  {
    id: 'nightEmergencies',
    run: (state, context) =>
      resolvePersistedNightEmergencies(state, context.clock),
  },
];

/** Ordered Night domain pass ids, in execution order. */
export const LABOR_NIGHT_PASS_IDS: readonly string[] = LABOR_NIGHT_PASSES.map(
  (pass) => pass.id,
);

/** Runs the full set of nightly domain passes in canonical order. */
export function runNightDomainPasses(
  state: FarmState,
  clock: FarmState['clock'],
  seed: string,
  delegationAdvanced = false,
  crops?: CropCatalog,
  grainHandling?: GrainHandlingCatalog,
): FarmState {
  const context: LaborNightPassContext = {
    clock,
    seed,
    delegationAdvanced,
    ...(crops === undefined ? {} : { crops }),
    ...(grainHandling === undefined ? {} : { grainHandling }),
  };
  let next = state;
  for (const pass of LABOR_NIGHT_PASSES) {
    next = pass.run(next, context);
  }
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
      // Fatigue couples to real field hours: the scheduler stamps each
      // progressed order with the tick's actual field hours, so attribute
      // `lastProgressHours` only when the order advanced on this tick instead
      // of booking a flat provisional constant. `hoursByOperator` is the
      // whole-day view with chores; pay accrual uses the order-only map since
      // `assign_task` priced the chore.
      const orderHoursByOperator = new Map<string, number>();
      for (const order of state.workOrders) {
        // A weather pause releases the operator's hand (the machine stays
        // reserved), so it must not accrue payable operator hours. Mirror the
        // scheduler's `orderHoldsOperator` authority here.
        const countsOrder =
          (order.status === 'active' ||
            order.status === 'complete' ||
            (order.status === 'paused_operator' &&
              order.pausedReason !== 'operator_no_show')) &&
          order.operatorId !== null &&
          order.operatorId !== 'CONTRACTOR';
        if (!countsOrder) continue;
        const progressedThisTick = order.lastProgressTick === clock.ticks;
        const actualHours = progressedThisTick
          ? Math.max(0, order.lastProgressHours ?? 0)
          : 0;
        const field = state.fields.find(
          (candidate) => candidate.id === order.fieldId,
        );
        const cropId = field?.cropStand?.cropId;
        // A flower cut's per-cut hours are booked exactly once by the
        // field-scoped `postFlowerCutLabour` posting at harvest completion.
        // Booking the whole acreage rate again on every active tick of the
        // harvest order double-charged the crew, so the daily order-hours pass
        // leaves the cut order to the posting and only counts ordinary orders.
        if (
          cropId !== undefined &&
          isFlowerCropId(cropId) &&
          order.effectData?.kind === 'harvest_crop'
        ) {
          continue;
        }
        const bookedHours = actualHours;
        if (bookedHours <= 0) continue;
        orderHoursByOperator.set(
          order.operatorId,
          (orderHoursByOperator.get(order.operatorId) ?? 0) + bookedHours,
        );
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
        let alone = advanceOwnerWellbeingTick(
          state,
          clock,
          hoursByOperator,
          seed,
        );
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
      let injuryIncidents = 0;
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
      // Staged critical pay on tickets auto-verified by the delegation Night
      // releases to wages-payable here, using the same staged amount the
      // fail-closed path would have escrowed.
      const stagedReleaseByWorker = new Map<string, number>();
      for (const task of delegationNight.taskAssignments ?? []) {
        if (
          task.workerId === undefined ||
          task.pendingReviewPayCents === undefined ||
          task.status !== 'verified' ||
          task.reviewState !== 'reviewed_ok'
        ) {
          continue;
        }
        stagedReleaseByWorker.set(
          task.workerId,
          (stagedReleaseByWorker.get(task.workerId) ?? 0) +
            Math.max(0, Math.round(task.pendingReviewPayCents)),
        );
      }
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
          ) +
            choreHoursForWorkerOnDay(
              state,
              worker.id,
              clock.yearIndex,
              clock.day,
            ),
          rawHours,
        );
        // `planChore` already charged the chore's fatigue and overtime premium
        // at assignment, so the whole-day cycle covers only order and duty
        // hours; folding chores in here would double-charge both.
        const absoluteDay = absoluteRunDay(clock.yearIndex, clock.day);
        const daySeam = state.workerSeams?.find(
          (entry) => entry.workerId === worker.id,
        );
        const milkingHoursToday =
          daySeam?.milkingHoursDay === absoluteDay
            ? (daySeam.milkingHoursToday ?? 0)
            : 0;
        // A synchronous per-cut flower posting already paid the overtime
        // premium and fatigue for its hours, so remove those hours from the
        // Night cycle to keep one charge per cut (FCC-10).
        const settledCutHours =
          daySeam?.cutHoursSettledDay === absoluteDay
            ? Math.max(0, daySeam.cutHoursSettledToday ?? 0)
            : 0;
        const cycleHours = Math.max(
          0,
          Math.max(
            operatorHoursWorkedOnDay(state, worker.id, absoluteDay) -
              settledCutHours,
            rawHours,
          ),
        );
        const cycle =
          isNight &&
          injury === undefined &&
          illness === undefined &&
          cycleHours > 0
            ? dailyLaborCycle(worker, cycleHours)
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
        // Workers are hired working capacity with no housing simulation: the
        // only wage pressure on morale is a below-floor hourly rate.
        const wagePressure =
          updated.hourlyWageCents < PROVISIONAL_WAGE_FLOOR_CENTS ? -20 : 0;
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
                milkingHoursToday,
              )
            : undefined;
        if (rolledInjury !== undefined) {
          injury = rolledInjury;
          injuries += 1;
          injuryIncidents += 1;
          notices.push({
            id: `NOTICE-INJURY-${worker.id}-${clock.yearIndex}-${clock.day}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'WORKER_INJURY',
            message: `${worker.id} injured (${rolledInjury.kind}); wages remain payable`,
          });
          notices.push({
            id: uniqueNoticeId(
              `NOTICE-SAFETY-${clock.yearIndex}-${clock.day}`,
              notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'SAFETY_INCIDENT',
            message: `Worker injury incident: ${worker.id} (${rolledInjury.kind})`,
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
                  bookedHours,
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
        const stagedFailedPayCents = failedStagedReviewWithholdingCents(
          reviewFailedState,
          next,
        );
        const settled = settleWorkerPay(
          next,
          failedPayCents > 0 ? failedPayCents : undefined,
          stagedFailedPayCents,
        );
        wagesPayable +=
          settled.amountCents + (stagedReleaseByWorker.get(worker.id) ?? 0);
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
            ) -
              PAYROLL_DEADLINE_DAYS -
              unionRepPayrollGraceDays(state),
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
      const releasedPendingTaskIds = new Set(
        (delegationNight.taskAssignments ?? [])
          .filter(
            (task) =>
              task.pendingReviewPayCents !== undefined &&
              task.status === 'verified' &&
              task.reviewState === 'reviewed_ok',
          )
          .map((task) => task.id),
      );
      const taskAssignmentsAfterRelease =
        releasedPendingTaskIds.size === 0
          ? delegationNight.taskAssignments
          : (delegationNight.taskAssignments ?? []).map((task) =>
              releasedPendingTaskIds.has(task.id)
                ? (({ pendingReviewPayCents: _pending, ...rest }) => rest)(task)
                : task,
            );
      let next: FarmState = {
        ...delegationNight,
        ...(taskAssignmentsAfterRelease === undefined
          ? {}
          : { taskAssignments: taskAssignmentsAfterRelease }),
        ...(clearedSeams === undefined ? {} : { workerSeams: clearedSeams }),
        ...(injuryIncidents === 0
          ? {}
          : {
              safety: {
                incidents: (state.safety?.incidents ?? 0) + injuryIncidents,
              },
            }),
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
