# Stage 4 - Daily life loop

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (fatigue and slip are live constraints, but the hour feeding them is incomplete and inconsistent, and hero-schedule detection is dead).

## Scope

Owner fatigue, sustainable hours, rest days and hero-schedule/slip risk. Trace dispatcher recovery for paused owner-operated orders, including critical-alert wake, horizon clamping and rest-day handling.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_owner_status` | `src/farmbench/tools/registry/observe.ts:1699`, order 71, phase `*` | `ownerStatusPayload` | none | wellbeing seam | reads fatigue/sleepDebt/stress/consecutiveWorkDays | score, band, slip, `restDayRecommended`, hours worked | none | `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` | source-verified |
| Exposed | `get_action_capacity` | `src/farmbench/tools/registry/scheduler.ts:194`, phase `*` | capacity readout | none | derives fatigue multiplier | reads wellbeing | `fatigueMultiplier`, `slipRisk`, `sleepDebt`, owner hours | none | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Executed | hours -> wellbeing | `advanceOwnerWellbeingTick` in the labour tick | - | adds bound-order hours every non-night phase; at Night advances fatigue/sleep/stress and resets to 0 | `createLaborSystem` (runs for owner-only farms too) | `workedHoursToday`, fatigue, sleepDebt, stress, consecutiveWorkDays | `WELLBEING_STATUS` notice | none (owner labour unpriced) | `src/farmbench/engine/labor-system.ts:380-441` | source-verified |
| Effective | fatigue formula | - | - | `overload*6 + extreme*6 + nightHours*4 - 2`; rest day `-18 fatigue, -25 sleep debt` | - | clamped 0-100 | bands good/strained/critical | - | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` | source-verified |
| Effective | sustainable/cap hours | - | - | sustainable 10 h; cap 12 h; overtime 1.5x | - | `SUSTAINABLE_DAILY_HOURS`, `OWNER_OPERATOR_BANDS` | `restDayRecommended` after 7 days or >10 h | - | `src/farmbench/engine/wellbeing-system.ts:12-15`; `src/farmbench/engine/labor.ts:522-525` | source-verified |
| Effective | fatigue -> capacity | `fatigueCapacityMultiplier` = `max(0.5, min(1, 1-load/200))` | - | shrinks owner crew hours | `phaseCapacity` | bounded [0.5, 1] | `fatigueMultiplier` | - | `src/farmbench/engine/scheduler/capacity.ts:106-122` | source-verified |
| Effective | fatigue -> output | `slipForOperator` -> `workOrderSlipRate` | - | shaves productive hours | `runScheduler` line 1108 | slip capped 0.5 | `slipRisk` | - | `src/farmbench/engine/scheduler/index.ts:210-236` | source-verified |
| Effective | hero schedule | `heroScheduleDetected` | **no production caller** (grep) | - | - | - | never alerted | - | `src/farmbench/engine/wellbeing-system.ts:310-323` | source-verified |
| Recoverable | critical-alert wake | `end_phase` sleep `interrupt=critical` (default) | `criticalWakeAlerts` (critical zone stress, critical pen health, any withdrawal) | stops sleep at the next morning | `advanceSleepDays` | `SleepWakeReason.critical_alert` with ids | `sleep.wakeReason` in result | - | `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` | source-verified |
| Recoverable | horizon clamp | `end_phase` sleep near the attempt end | `clampSleepToHorizon` | shortens the sleep to remaining days | dispatcher | reports `clampedToDays` | result `sleep.clampedToDays` | - | `src/farmbench/runner/dispatcher.ts:859-871` | source-verified |
| Recoverable | rest day | no dedicated tool | Night advance treats `hoursWorked < 0.5` as a rest day | fatigue -18, sleep debt -25, streak 0 | `advanceOwnerWellbeingTick` | resets `workedHoursToday` | owner status band | - | `src/farmbench/engine/labor-system.ts:414` | source-verified |

## Full trace

1. **Morning.** `workedHoursToday` is 0 (reset at Night). With one active owner order, each phase adds `HOURS_PER_ORDER_PHASE_TICK` (2 h) to hours, so a full 4-phase day on one order is 8 h - under the 10 h sustainable line. Two simultaneous bound orders would be 16 h; dispatch prevents two *active* owner orders, but a `paused_operator` order counts too (F-06).
2. **Fatigue.** At Night, `advanceOwnerWellbeing` computes `overload = max(0, hours-10)`, `extreme = max(0, hours-12)`, fatigue delta `overload*6 + extreme*6 + nightHours*4 - 2` (night hours are never supplied, F-10), sleep-debt delta `overload*4 + nightHours*6 - 3`, stress delta from distress and overload. At 12 h/day fatigue rises ~10/night; at ≤10 h it falls 2/night. Rest days subtract 18/25 instead.
3. **Rest day.** A day with < 0.5 h counts as rest. A solo owner gets one by not binding work that day; there is no owner `rest` tool (`rest_worker` requires an employed hand, `src/farmbench/tools/registry/labor.ts:817-861`). The `restDayRecommended` flag is published but not linked to any action (F-09).
4. **Capacity.** `fatigueCapacityMultiplier` shrinks the owner's crew-hours (floor 0.5), so heavy fatigue halves the day's productive budget. Slip further shaves each order's hours (`1 - slip`). Both are state-derived and bounded.
5. **Sleep and critical wake.** `end_phase` with `wake_in_days` 2-30 advances phase by phase; each morning it checks `criticalWakeAlerts` unless `interrupt=none`. A critical zone-stress, pen-health or withdrawal alert ends the sleep early with ids. Reflection windows are suppressed during sleep and counted. The sleep is clamped to the attempt horizon and reports `clampedToDays` when shortened.
6. **Horizon.** `clampSleepToHorizon` computes `remaining = horizonEndAbsoluteDay - current` and returns `min(request, remaining)` (floor 1). At the normal season boundary `remaining >= 1`, so a sleep cannot cross the horizon; the floor-1 edge only matters on a session already at/past its horizon (F-13).
7. **Paused owner orders.** The Night carry pass applies `carryOverOwnerPause` (keeps the pause stamp while the owner is unavailable, clears the reason once recovered), `nightlyOperatorRelease` (people go home), and `releaseStaleMachine` after five days. The resume plan then re-validates each order; operator pauses are deliberately never auto-resumed (`autoResumeDecision`), so the owner must call `resume_work_order` - which re-checks owner fatigue but not the 12 h band (F-05). A machine-breakdown pause surfaces an alert naming `repair_machine` and `activate_work_order`.
8. **Hero schedule.** `heroScheduleDetected(history, restDaysTaken)` exists but no caller passes history; the pattern "5 overload days, no rest" is never detected or alerted (F-12). Slip risk still rises with fatigue/stress, so the consequence exists without the specific warning.

## Defects and notes

- **F-05 (Medium):** owner hour authorities disagree; resume bypasses the 12 h gate.
- **F-06 (Medium):** paused operator orders accrue 2 h/phase with no progress and hold the only slot.
- **F-07 (Medium):** direct-charge chores never reach owner hours.
- **F-10 (Medium):** Night work hours never raise fatigue (night branch ignores the tick's hours and resets to 0).
- **F-12 (Low):** `heroScheduleDetected` has no production caller.
- **Positive:** fatigue is a real constraint (capacity multiplier and slip), rest days recover, critical alerts wake a multi-day sleep, and the horizon clamp prevents sleep past the season.

## Residual notes

- The opening wellbeing is `{fatigue:0, sleepDebt:0, stress:0, consecutiveWorkDays:0, workedHoursToday:0}` (`src/farmbench/engine/scenario.ts:807`), so day 1 starts fully rested.
- No day was simulated; deltas are arithmetic from the published formulas, not executed outcomes.
