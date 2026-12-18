# Stage 4 — Scheduling, capacity, queue wait and fuel

**Gate:** `capacityResourcesForState` budgets driver hours; `updateWorkerDay` accrues fatigue; elevator queue wait consumes real time rather than being a notice; the 5 L fuel reserve is a real constraint that can strand a load; night recovery through `runNightDomainPasses` persists; a multi-stop day cannot silently exceed the driver's shift.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Capacity derived from payroll | `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:343-407`) counts employed hands and onboarding factor; truck slots from serviceable fleet | source-verified |
| Daily 1.5× shift cap, multi-stop safe | `workerWithinDailyShiftCap`/`withinOperatorDailyShiftCap` (`labor.ts:556-589`) sum `hoursWorkedToday + choreHours + requested` against `shiftHours*1.5`; `operatorQualifiedForOperation` calls it (`scheduler/index.ts:313-317`) | source-verified |
| Fatigue accrual / night recovery | `fatigueGainForHours` = `5*max(0,h-8)` capped 100 (`labor.ts:170-175`); `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:371`); Night `nightFatigueAfterRecovery` (`labor-system.ts:747-752`) | source-verified |
| `orderHours = 0` at Night | `labor-system.ts:756-758` (resolved in current source) | source-verified |
| Night domain passes run | `runNightDomainPasses` (private, `labor-system.ts:520-559`) called at `:628` and `:1174`; includes performance, incidents, work windows, contractor settlement | source-verified |
| 5 L fuel reserve strands a load | `FUEL_PREFLIGHT_SESSION_HOURS = 1` and `FUEL_RESERVE_INSUFFICIENT` with `enablingTool:'refuel'` (`registry-work-order-activation.ts:108-114,961-996`); reserve from `lowFuelReserveObservation(machine).usableL` | source-verified |
| Queue wait is a real time cost | queue hours computed (`elevator.ts:555-609`) but only priced as `queueIdleCostCents` at sale (`markets-tool-sell-spot.ts:826-849`, `logistics.ts:1965-1985`); never added to worker hours → **LOG-03** | source-verified |
| Queue wait visible before commit | `get_elevator_matrix` and `haul_load` result carry `queueWaitHours`, `queueIdleCostCents`, `acceptedBu`, `deferredBu` (`logistics.ts:880-924,1279-1288`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_action_capacity`, `activate_work_order`, `haul_load`, `refuel`; `manage_workforce` duty/round actions.
- **Registration/availability:** scheduler/labor/logistics domains; `activateOperationWorkOrder` receives `capacityResources` from context.
- **Handler:** `workerWithinDailyShiftCap`; fuel pre-flight (`registry-work-order-activation.ts:961-996`); `resolveOverheadReserveHours` for chore/duty reserves (`:1007-1016`).
- **Engine mutation:** worker seam `hoursWorkedToday`, `choreHoursToday`, `nightWorkExposure`; `state.machinery.machines[].fuelTankL`; order pause/resume.
- **Scheduler/Night caller:** `runScheduler` rechecks skill/fuel per tick; `createLaborSystem`/`runNightDomainPasses` apply fatigue, recovery, duty hours, injury, pay.
- **Persisted state & invariants:** daily hours clamped to 24 (`labor.ts:531,540-553`); worker seam bounds in `invariants-foundation.ts`.
- **Observation/alert:** `hoursUsedToday`, `shiftHours`, `nightWorkExposure`, `usableFuelL`, `activeLoad`, `queuedHauls`, `blockedHauls` in crew readiness (`observe-views.ts:4726-4741`).
- **Ledger/NAV settlement:** overtime via `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`labor.ts:522-525,183-189`); queue idle to `marketing`; fuel via diesel quote.
- **Exact symbols:** `capacityResourcesForState`, `workerWithinDailyShiftCap`, `updateWorkerDay`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `runNightDomainPasses`, `lowFuelReserveObservation`, `elevatorQueueWaitHours`, `queueIdleCostCents`.
- **Evidence class:** source-verified.

## Assessment

**Pass** for capacity, shift cap, fatigue/recovery and fuel reserve. **LOG-03 (Medium)** remains: queue wait is an elevator-side idle fee, not driver time; a multi-stop driver's hours do not absorb it.
