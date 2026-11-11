/** Advances worker availability and settles labor pay during each simulation tick. */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { WorkerInjuryState, WorkerState } from './labor.ts';
import { settleWorkerPay, updateWorkerDay } from './labor.ts';
import {
  jobSatisfaction,
  PAYROLL_DEADLINE_DAYS,
  payrollDepositCents,
  payrollPenaltyCents,
  retentionOfferCents,
  type WorkersCompSeverity,
  workersCompClaimCents,
  workersCompFarmCostCents,
  workersCompPremiumCents,
} from './labour-management.ts';
import { accountBalanceCents, post } from './ledger.ts';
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
      const compClaims: {
        readonly workerId: string;
        readonly serious: boolean;
        readonly dailyWageCents: number;
        readonly daysLost: number;
        readonly covered: boolean;
      }[] = [];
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

        // T11 injury hook: eligibility replays the day's worked hours from
        // accrued pay (the Night snapshot settles after this roll), so
        // heavily scheduled hands face the hazard here. The roll, the
        // claim posting and the snapshot below all stay Night-only per
        // 24 §2.2; the QUIT lottery underneath is untouched.
        const approxDayHours =
          updated.hourlyWageCents > 0
            ? Math.min(24, updated.payAccruedCents / updated.hourlyWageCents)
            : 0;
        const rolledInjury =
          isNight && injury === undefined
            ? rollInjury(
                updated,
                approxDayHours,
                seed,
                clock.day,
                clock.yearIndex,
              )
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
      // T11 Night snapshot (Night-only per 24 §2.2): payroll deadline aging
      // plus the injury comp-claim hook. Wages accrue to wagesPayable above;
      // the late penalty is quoted here and posted by finance; comp claims
      // post here to insurance/cash as their own ledger line. The reserve
      // bond is never touched: it funds overtime draws only.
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
            ledger = post(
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
      const payrollPenaltyQuoteCents = payrollPenaltyCents(
        wagesPayable,
        payrollOverdueDays,
      );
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

      let next: FarmState = {
        ...state,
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
