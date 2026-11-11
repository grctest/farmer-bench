/** Advances worker availability and settles labor pay during each simulation tick. */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { WorkerInjuryState, WorkerState } from './labor.ts';
import { settleWorkerPay, updateWorkerDay } from './labor.ts';
import {
  jobSatisfaction,
  payrollDepositCents,
  retentionOfferCents,
} from './labour-management.ts';
import { safetyIncidentRate } from './safety-system.ts';
import type { FarmState } from './state/types.ts';
import type { TickSystem } from './tick.ts';
import { advanceOwnerWellbeing } from './wellbeing-system.ts';

/** Rolling morale target anchor for a newly hired worker. */
const STARTING_MORALE = 75;
/** Morale at or below this level can trigger a resignation. */
const QUIT_MORALE_FLOOR = 15;
/** Per-night resignation probability once morale is at the floor. */
const QUIT_PROBABILITY = 0.05;
/** Provisional wage floor used for morale pressure when no band is available. */
const PROVISIONAL_WAGE_FLOOR_CENTS = 1_500;

/** Returns the worker's provisional stress input for job satisfaction. */
function workerStress(worker: WorkerState): number {
  let stress = worker.shiftHours > 10 ? 10 : 0;
  if (worker.injury !== undefined) stress += 20;
  return stress;
}

/** Rolls one injury hazard for a heavily scheduled worker. */
function rollInjury(
  worker: WorkerState,
  hoursWorked: number,
  seed: string,
  day: number,
  yearIndex: number,
): WorkerInjuryState | undefined {
  if (worker.injury !== undefined || hoursWorked < 8) return undefined;
  const certified = (worker.certifications ?? []).some((cert) =>
    ['equipment_training', 'wps_handler'].includes(cert),
  );
  const rate = safetyIncidentRate(certified, 0.0002, worker.fatigue);
  const draw = uniform(
    seed,
    'labor',
    day,
    rngPhaseCoordinate(yearIndex, 'night', 'injury', worker.id),
    0,
  );
  if (draw >= rate) return undefined;
  const serious = !certified && worker.fatigue > 60;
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

/** Advances owner wellbeing even when no hired workers exist. */
function advanceOwnerWellbeingTick(
  state: FarmState,
  clock: FarmState['clock'],
  hoursByOperator: ReadonlyMap<string, number>,
): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return state;
  if (clock.phase !== 'night') {
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          ...wellbeing,
          workedHoursToday:
            (wellbeing.workedHoursToday ?? 0) +
            (hoursByOperator.get('W-owner') ?? 0),
        },
      },
    };
  }
  const accumulated = wellbeing.workedHoursToday ?? 0;
  const advanced = advanceOwnerWellbeing(
    {
      fatigue: wellbeing.fatigue,
      sleepDebt: wellbeing.sleepDebt ?? 0,
      stress: wellbeing.stress,
      health: wellbeing.health ?? 100,
      consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
    },
    {
      hoursWorked: Math.max(0, Math.min(24, accumulated)),
      restDay: accumulated < 0.5,
    },
  );
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: { ...advanced, workedHoursToday: 0 },
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-WELLBEING-${clock.yearIndex}-${clock.day}`,
        day: clock.day,
        phase: clock.phase,
        code: 'WELLBEING_STATUS',
        message: 'Wellbeing status updated',
      },
    ],
  };
}

/** Creates the daily workforce system that updates hours and settles night wages. */
export function createLaborSystem(): TickSystem {
  return {
    name: 'labor',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const isNight = clock.phase === 'night';
      // Fatigue couples to real field hours: each active/paused order bound to
      // the operator counts ~2h per phase tick (provisional).
      const hoursByOperator = new Map<string, number>();
      for (const order of state.workOrders) {
        if (
          (order.status === 'active' ||
            order.status === 'paused_weather' ||
            order.status === 'paused_operator') &&
          order.operatorId !== null &&
          order.operatorId !== 'CONTRACTOR'
        ) {
          hoursByOperator.set(
            order.operatorId,
            (hoursByOperator.get(order.operatorId) ?? 0) + 2,
          );
        }
      }
      if (state.labour === undefined) {
        return advanceOwnerWellbeingTick(state, clock, hoursByOperator);
      }
      let wagesPayable = state.labour.wagesPayableCents;
      let quits = 0;
      let injuries = 0;
      const notices = [...state.notices];
      const workers = state.labour.workers.map((worker) => {
        if (!worker.employed) {
          return worker;
        }
        let injury = worker.injury;
        if (isNight && (worker.timeOffDays ?? 0) > 0) {
          const remaining = (worker.timeOffDays ?? 0) - 1;
          const recovered = updateWorkerDay(worker, {
            hoursWorked: 0,
            overtimeAllowed: false,
            overtimeMultiplier: 1,
          });
          return {
            ...recovered,
            ...(remaining > 0 ? { timeOffDays: remaining } : {}),
            fatigue: Math.max(0, worker.fatigue - 12),
            morale: Math.min(100, (worker.morale ?? STARTING_MORALE) + 5),
          };
        }
        if (isNight && injury !== undefined) {
          const remaining = injury.daysRemaining - 1;
          injury =
            remaining <= 0
              ? undefined
              : { ...injury, daysRemaining: remaining };
        }
        const rawHours = isNight ? 0 : (hoursByOperator.get(worker.id) ?? 1);
        const hoursWorked = injury === undefined ? rawHours : 0;
        const updated = updateWorkerDay(worker, {
          hoursWorked,
          overtimeAllowed: hoursWorked > worker.shiftHours,
          overtimeMultiplier: 1.5,
        });
        const stress = workerStress(updated);
        const satisfaction = jobSatisfaction(updated, {
          fatigue: updated.fatigue,
          stress,
        });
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

        const rolledInjury =
          isNight && injury === undefined
            ? rollInjury(updated, rawHours, seed, clock.day, clock.yearIndex)
            : undefined;
        if (rolledInjury !== undefined) {
          injury = rolledInjury;
          injuries += 1;
          notices.push({
            id: `NOTICE-INJURY-${worker.id}-${clock.yearIndex}-${clock.day}`,
            day: clock.day,
            phase: clock.phase,
            code: 'WORKER_INJURY',
            message: `${worker.id} injured (${rolledInjury.kind}); wages remain payable`,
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
          if (draw < QUIT_PROBABILITY) {
            employed = false;
            resignedDay = clock.day;
            resignedYearIndex = clock.yearIndex;
            quits += 1;
            notices.push({
              id: `NOTICE-QUIT-${worker.id}-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'WORKER_QUIT',
              message: `${worker.id} resigned; accrued wages remain payable`,
            });
          }
        }

        const { injury: priorInjury, ...workerRest } = updated;
        void priorInjury;
        const next: WorkerState = {
          ...workerRest,
          morale,
          employed,
          ...(injury === undefined ? {} : { injury }),
          ...(resignedDay === undefined ? {} : { resignedDay }),
          ...(resignedYearIndex === undefined ? {} : { resignedYearIndex }),
        };
        if (!isNight) {
          return next;
        }
        const settled = settleWorkerPay(next);
        wagesPayable += settled.amountCents;
        return settled.worker;
      });

      const activeWorkers = workers.filter((worker) => worker.employed);
      const averageSatisfaction =
        activeWorkers.length === 0
          ? 1
          : Math.round(
              (activeWorkers.reduce((total, worker) => {
                const score = jobSatisfaction(worker, {
                  fatigue: worker.fatigue,
                  stress: workerStress(worker),
                });
                return total + score;
              }, 0) /
                activeWorkers.length) *
                1000,
            ) / 1000;

      const previousManagement = state.extendedSystems?.labourManagement;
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
            };

      let next: FarmState = {
        ...state,
        labour: {
          workers,
          wagesPayableCents: wagesPayable,
        },
        ...(labourManagement === undefined ||
        state.extendedSystems === undefined
          ? {}
          : {
              extendedSystems: {
                ...state.extendedSystems,
                labourManagement,
              },
            }),
        notices,
      };
      next = advanceOwnerWellbeingTick(next, clock, hoursByOperator);
      const extendedSystems = next.extendedSystems;
      if (extendedSystems?.household !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-HOUSEHOLD-LABOUR-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'HOUSEHOLD_LABOUR',
              message: 'Household labour status updated',
            },
          ],
        };
      }
      return next;
    },
  };
}
