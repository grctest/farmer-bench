# Stage 4 — Scheduling, capacity and fatigue

**Verdict: Partially functional (source-verified).** Operator capacity, fatigue accrual/recovery, the `shiftHours × 1.5` cap, 1.5× overtime and exhaustion gating are all wired through scheduler and Night. One attendance-rate defect (OPE-07, per-tick no-show roll) affects this stage's day-level reliability model.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `set_worker_schedule`, `rest_worker`, `delegate_work_order`, `resume_work_order`, `get_worker_exposure` | Pass |
| **Reachable** | Worker must be employed; schedule values validated `(0,12]`; time-off 0–60 | Pass (patch defect OPE-01) |
| **Executed** | `updateWorkerDay` accrues fatigue and pay; Night settles; scheduler pauses exhausted operator | Pass |
| **Effective** | Fatigue ≥90 removes availability; 1.5× band prevents over-booking; overtime multiplier affects pay | Partial (OPE-07 attendance inflation) |
| **Observable** | Observation/`get_worker_exposure` exposes fatigue, hours used, shift, overtime, pool capacity | Pass |
| **Durable** | Fatigue, daily-hours seam and pay accrued persist; `resetOperatorDailyHoursNight` clears daily hours | Pass |

## Complete trace

- **Capacity:** `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts`) sets `crew = 1 + employed`, `bindableCrew = 1 + count(workerAvailable(worker, worker.shiftHours))`, plus serviceable trucks. `get_worker_exposure` reports `crewHours = Σ employed.shiftHours`, `reserveHours`, `schedulableCrewHours`, owner hours and work window.
- **Fatigue:** `fatigueGainForHours = min(100, 5 * max(0, hours - 8))` (`labor.ts`), applied in `updateWorkerDay`; night work adds `NIGHT_WORK_FATIGUE_PER_CHORE`; Night recovery is `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`nightFatigueAfterRecovery` in `labor-system.ts`), and time-off calls `updateWorkerDay(0h)` + morale +5.
- **Availability:** `workerAvailable` (`src/farmbench/engine/labor.ts:518`) = employed ∧ no injury ∧ no illness ∧ `timeOffDays <= 0` ∧ `fatigue < 90` ∧ `hours <= shiftHours * 1.5`. `withinOperatorDailyShiftCap` enforces `used + choreHours + requested <= shiftHours * 1.5` (`MAX_DAILY_WORKED_HOURS = 24`).
- **Exhaustion:** `fatigue ≥ 90` → `workerAvailable` false; scheduler detects and pauses the order with reason `operator_exhausted` + `WORKER_EXHAUSTED`-class effect (via `pauseWorkOrder`); activation and `resume_work_order` return `OPERATOR_EXHAUSTED` with `enablingTask: reassign...`. Reassignment path: `delegate_work_order` to a present qualified hand then `resume_work_order`; recovery: `rest_worker` (time off → nightly recovery) or one Night recovery per 12 points.
- **Overtime / cap:** `DAILY_SHIFT_CAP_MULTIPLIER = 1.5` (`labor-system.ts`); `TASK_OVERTIME_MULTIPLIER = 1.5` (`task-assignments.ts:199`); `updateWorkerDay` applies the overtime multiplier when `overtimeAllowed`; `planChore` applies 1.5× for work beyond the shift; `assign_task` passes the real overtime flag/multiplier.
- **One-time settlement:** `settleWorkerPay` (`labor.ts`) is called at Night by `createLaborSystem` and adds `amountCents` to `labour.wagesPayableCents` once per worker; `pay_payroll` then draws down `payAccruedCents`.
- **Scheduler / Night callers:** `createLaborSystem` order-hour accounting per active/paused order, chore hours, duty hours; `runNightDomainPasses` (private, called from Night) performs worker settlement; `resetOperatorDailyHoursNight`.
- **Persisted state / invariants:** `WorkerState.fatigue`, `payAccruedCents`, `dailyHoursWorked` seam, `labour.wagesPayableCents`; `assertLabourWorkers` validates fatigue 0–100.
- **Observation / alerts:** fatigue, `hoursUsedToday`, `shiftHours`, `overtimeMultiplier`, `resignationRisk`; exhaustion pause notice names the reassign path.

## Findings

- **OPE-07 (High):** the scheduler's no-show roll uses `taskSeq: completedClock.ticks` with no per-day memo, so each phase tick re-rolls independently (a 0.4 no-show operator effectively misses ~87% of started days rather than 40%). See Stage 10.
- **OPE-01 (Medium):** schedule patch semantics reset omitted optional fields. See Stage 10/11.
