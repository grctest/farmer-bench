# Stage 1 — Orientation

## Question

What must a tool-calling farmer track to prove that paused-order TTL, the overdue bump cap, machine hold days, and calendar-keyed lifecycle aging survive day 365?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (lines 37–41) publishes `MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `setResumeConditions`/`resumeConditionsMet`, and `autoResumeDecision` as a re-validation state machine: a closed window cancels with a sunk-cost booking, an operator pause is never auto-resumed, unmet gates hold. `lat.md/core-primitives.md#Calendar` (lines 25–29) publishes `absoluteRunDay` as the conversion to one monotonic index; `lat.md/simulation.md#Absolute day and horizons` (lines 31–35) says that conversion is what horizons and deadlines rely on. `lat.md/finance-night.md#Lifecycle and household` (lines 7–11) says `financialLifecyclesNight` runs first and advances financial lifecycles. `lat.md/testing-readiness.md#Stress horizons and comparability` (line 17) already records the suspicion: "Carry-over and upkeep ages are keyed to crop-year day and reset at the year boundary."

## What works

- The constants are real and closed: `src/farmbench/engine/scheduler/carry-over.ts:17` `MACHINE_HOLD_DAYS = 5`, `:20` `AUTO_CANCEL_PAUSED_DAYS = 21`, `:27` `OVERDUE_AUTO_CANCEL_DAYS = 21`, `:36` `OVERDUE_BUMP_CAP = 7` (probe `constants` confirms all four).
- Work orders carry a `pausedYearIndex` alongside `pausedDay` (`work-orders.ts:283-285`), and `pauseWorkOrder` writes both from the live clock (`work-orders.ts:527-549`). The data needed for cross-year aging exists in state.
- `absoluteRunDay` exists and is correct (`calendar.ts:45-53`), returning `(yearIndex * 365) + day - 1`; the helper probe used it to establish a true elapsed span of 14 days across a 0:358 → 1:7 boundary.
- The four lifecycle record families are calendar-keyed with `(yearIndex, day)`: `optionExpired` (`options.ts:260-269`), `ecosystemRecordExpired` (`ecosystem-markets.ts:235-247`), negotiation expiry (`negotiation.ts:244-252`), land-auction/renegotiation expiry (`lease-engine.ts:892,1160`).

## What is broken or missing for an AI agent

- `src/farmbench/core/calendar.ts#absoluteRunDay` has production callers only in `src/farmbench/season/attempt.ts:397,472,515` (horizon clamping). Grep across `src/` finds **no** caller in `scheduler/carry-over.ts`, `scheduler/index.ts`, or `finance/lifecycle-night.ts`: the carry-over TTL and aging paths never use the monotonic coordinate the docs call canonical.
- The agent-facing `WorkOrderObservation` (`observe.ts:273-293`) exposes `priority` and `dueDay` but not `pausedDay`, `pausedYearIndex`, `overdueBumps`, or a remaining TTL — so an agent cannot tell that aging reset.
- The clock's one-based `day` resets at the boundary (`clock.ts#advancePhase`), and every TTL helper is handed that value directly (see stages 2–6), so "absolute crop-year day" in the `dueDay` comment (`work-orders.ts:272`) is misleading: there is no due *year* key on the record at all.

## Fix

1. Thread `absoluteRunDay(order.pausedYearIndex, order.pausedDay)` (or the existing inline `(yearIndex - lastYear) * 365 + day - lastDay` pattern from `intercropping.ts:215` and `care.ts:125`) through every TTL/hold/overdue helper, and pass `absoluteRunDay(clock.yearIndex, clock.day)` as `currentDay`.
2. Add `dueYearIndex` to `WorkOrderState` so an overdue deadline has the same cross-year key a pause already has.
3. Extend `WorkOrderObservation` with `pausedAbsoluteDay`, `pausedDays`, `pausedDaysRemaining`, `overdueDays`, and `overdueBumps` so the orientation is observable.

## Evidence citations

`carry-over.ts:17,20,27,36`; `work-orders.ts:272,283-285,527-549`; `calendar.ts:45-53`; `clock.ts:100-141`; `finance/lifecycle-night.ts:25-34`; `observe.ts:273-293`; `season/attempt.ts:397,472,515`; probe `constants`, `scenario`, `helpersAtCropYearDay7`, `helpersAtDay365`.
