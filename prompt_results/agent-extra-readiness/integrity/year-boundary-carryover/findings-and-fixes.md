# Findings and fixes - year-boundary carryover

Lens: paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging to and past day 365.
Method: static audit only. No tests, benchmarks or season simulations were run, per the operator brief. Every finding cites a file/symbol pair and its live-caller chain (or states that the chain is tests-only).

Severity rubric:
- Critical - breaks the normal play loop or corrupts a default run.
- High - a documented guarantee in this lens is unreachable or wrong in ordinary play.
- Medium - wrong or unreliable in a supported but non-default mode (multi-year, restored state, scarcity).
- Low - advisory/telemetry/docs defect, or an off-by-one with limited consequence.

## Summary

| Id | Severity | Title | Primary symbol |
| --- | --- | --- | --- |
| F-01 | High | Overdue bump/cancel has no live due-date producer | `WorkOrderState.dueDay` / `OVERDUE_BUMP_CAP` |
| F-02 | Medium | Restored orders without `pausedYearIndex` restart TTL and machine hold at the boundary | `pausedDays` |
| F-03 | Medium | Stale-machine release leaves the configured attachment bound | `releaseStaleMachine` |
| F-04 | Medium | Default 365-day horizon ends exactly at the boundary; no cross-year Night runs | `SEASON_HORIZON_DAYS` |
| F-05 | Medium | `dueYearIndex` defaults to year 0 and is re-anchored at Night | `absoluteDueDay` |
| F-06 | Low | Lifecycle records without year fields never expire | `ecosystemRecordExpired` |
| F-07 | Low | Structure wear cadence keyed to crop-year day | `structuresWearNight` |
| F-08 | Low | Complaint-notice dedupe window is year-blind | `applyWildlifeNightComplaints` |
| F-09 | Low | Night TTL check bypasses the single comparator; overdue cap uses a different boundary rule | `isPastAutoCancelThreshold` |
| F-10 | Low | Machine hold is off-by-one and is re-bound before the resume decision | `isStale` / `reassignStaleMachine` |
| F-11 | Low | `stale` flag is never cleared on resume | `resumeWorkOrder` |
| F-12 | Low | `sunkCostCents` is always zero; cancellation ledger branch is dead | `applyResumeCancel` |
| F-13 | Low | Pause-kind helpers have no production caller; pause tool hard-codes operator | `pausedKindForReason` |
| F-14 | Low | `predictedClearTick` returns a forecast index, not a simulation tick | `predictedClearTick` |
| F-15 | Low | Planting-deadline `daysUntil` does not wrap at the year boundary | `plantingWindowDeadlines` |
| F-16 | Low | `canResumePausedOrder` is published with no production caller | `canResumePausedOrder` |

Counts: Critical 0, High 1, Medium 4, Low 11.

---

## F-01 - High - Overdue bump/cancel has no live due-date producer

Where: `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState.dueDay` (field, lines 487-494), `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP` (line 117), `#OVERDUE_AUTO_CANCEL_DAYS` (line 108), `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` overdue policy (lines 2398-2438).

Live-caller chain:
- `createSchedulerSystem` -> `isOverdue` -> `absoluteDueDay` -> `absoluteRunDay(order.dueYearIndex ?? 0, order.dueDay)`.
- `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts` lines 1262-1286) -> `createWorkOrder` with no `dueDay`/`dueYearIndex`.

What happens: every work order created through the public tool surface has `dueDay: null`, so `isOverdue` is always false, `overdueDays` is always 0, `overdueBumps` never increments and `overdueCancelDue` never fires. All `createWorkOrder` call sites were traced: `engine/automation.ts` line 691 (explicit `dueDay: null`), `engine/animal-enterprises.ts` line 785, `engine/agronomy-field-weather.ts` line 234, `tools/registry-work-orders.ts` line 1262, `tools/registry/scheduler.ts` lines 846 and 982. No scheduler tool schema accepts a due day. The `dueDay` at `engine/custom-job-market.ts` line 171 is on a `ScheduledItemState`; the resulting order is terminal and built with `dueDay: null` by `contractorBookingWorkOrder` (`engine/coop-system.ts` lines 872-893).

Expected: an agent can create or receive an order with a real due date, watch the bump reach `OVERDUE_BUMP_CAP`, and see the auto-cancel across the boundary.

Fix:
1. Add an optional `due_in_days` / `dueDay` + `dueYearIndex` to `CreateWorkOrderInput` consumers: either the `start_work_order` schema in `src/farmbench/tools/registry/scheduler.ts` or derive `dueDay` from the crop's final planting/harvest window in `createOperationWorkOrder`.
2. Stamp `dueYearIndex: state.clock.yearIndex` at creation, never at first observation.
3. Or, if the feature is intentionally dormant, remove `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `overdueDays`, `overdueCancelDue`, `dueYearIndex` and the `overdue*` observation fields so the docs do not advertise an unreachable guarantee.

Verification: a unit test creating a dated order on day 300 and advancing 30 nights should observe bump 1..7 then cancel; a cross-year variant should start on day 350 of year 0.

---

## F-02 - Medium - Restored orders without `pausedYearIndex` restart TTL and machine hold at the boundary

Where: `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (lines 366-385, fallback at 374-379).

Live-caller chain: `pausedDays` <- `isStale` <- `releaseStaleMachine` (Night, `scheduler/index.ts` line 2374) and `reassignStaleMachine` (`scheduler/index.ts` line 1756); `pausedDays` <- Night stale cancel (`scheduler/index.ts` line 2357); `pausedDays` <- `autoResumeDecision` (tools and Night plans); `pausedDays` <- `carryoverObservation` (`observe.ts` line 3761).

What happens: when `pausedDay` is set but `pausedYearIndex` is null/undefined, age is `Math.max(0, currentDay - pausedDay)`. After the boundary this is negative and clamps to 0, so the 21-day TTL and 5-day machine hold restart. With `pausedDay` late in the year the order can reset every year and never cancel or release its machine. `parsePersistedState` validates only collection shape (`persistence/persisted-json.ts` lines 157-178) and `assertWorkOrders` (`engine/state/invariants.ts` lines 904-1063) never checks the pairing, so a legacy snapshot restores silently.

Expected: a pause stamp means a pause age regardless of which year it started; missing year is treated as year 0, not as "today".

Fix: in `pausedDays`, when `order.pausedDay != null` and `order.pausedYearIndex == null`, use `absoluteRunDay(0, order.pausedDay)` (or require the caller to supply the year and throw). During `restoreRun` (`engine/facade.ts` lines 260-288) backfill `pausedYearIndex` from the snapshot clock. Add an invariant in `assertWorkOrders`: `pausedDay === null` iff `pausedYearIndex === null`, and both are safe integers in range.

Verification: restore a state with a paused order at day 350 year 0, cross the boundary, and assert 21-day cancellation happens on schedule.

---

## F-03 - Medium - Stale-machine release leaves the configured attachment bound

Where: `src/farmbench/engine/scheduler/carry-over.ts#releaseStaleMachine` (lines 405-417), `src/farmbench/engine/scheduler/work-orders.ts#boundAttachmentIds` (lines 1804-1815).

Live-caller chain: Night block (`scheduler/index.ts` line 2374) -> `releaseStaleMachine`; `boundAttachmentIds` <- `src/farmbench/tools/registry-work-order-activation.ts` line 1020 (busy-attachment refusal) and `invariants.ts` line 1442 (uniqueness).

What happens: `releaseStaleMachine` returns `{ ...order, machineId: null, stale: true }`. `configuredAttachmentId` (and `configuredHeaderId`/`powerUnitId`) remain. Because the order is still `paused_*`, `RESOURCE_HOLDING` includes it, so the attachment is still counted as committed and another order cannot activate with it. A stale hold therefore frees the tractor but not the implement.

Expected: when the machine hold expires, every resource binding of that order is released (or the order keeps them all coherently).

Fix: clear `configuredAttachmentId`, `configuredHeaderId` and `powerUnitId` in `releaseStaleMachine` (ideally reuse `withReleasedBindings` from `work-orders.ts` lines 775-783 for the binding fields). If the attachment is meant to stay for resume, do not count paused orders past `MACHINE_HOLD_DAYS` in `boundAttachmentIds`.

Verification: hold an order with a bound implement past the hold window and assert a second order can activate with that implement.

---

## F-04 - Medium - Default 365-day horizon ends exactly at the boundary

Where: `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` (line 9), `src/farmbench/season/cli.ts` default `--days` (lines 862-863), `src/farmbench/season/attempt.ts` target absolute day and provider loop (lines 487-491, 566-571), `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (lines 853-871).

Live-caller chain: `runSeasonCli` -> season options `days` -> `executeAttempt` -> `createSession({ horizonEndAbsoluteDay: startAbsoluteDay + days })` -> `clampSleepToHorizon` -> `advanceSleepDays`.

What happens: with the default 365 days, the attempt stops when the clock reaches absolute day 365, which is year 1 day 1. The Night of year 0 day 365 runs with `completedClock.yearIndex === 0`; no Night ever runs with year 1. The cross-year carryover code is therefore unexercised by the default benchmark, and an agent cannot pause on day 345 and watch the TTL cross 21 in a standard season.

Expected: the carryover guarantee is exercised by at least one standard scenario, or the docs state that it is only for extended horizons.

Fix: include an extended-horizon scenario (for example `--days 400`) in the carryover evidence set, or change the default season horizon if multi-year play is intended. Also change `Math.max(1, remaining)` in `clampSleepToHorizon` to `Math.max(0, remaining)` so a reached horizon cannot be exceeded by one day.

---

## F-05 - Medium - `dueYearIndex` defaults to year 0 and is re-anchored at Night

Where: `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay` (lines 1611-1621), `src/farmbench/engine/scheduler/index.ts` anchor block (lines 2379-2390).

Live-caller chain: `absoluteDueDay` <- `isOverdue` <- Night overdue policy and `sortWorkOrders` (`work-orders.ts` lines 1541-1557); `absoluteDueDay` <- `overdueDays` and `resumeWindowOpen` (carry-over lines 529-575) <- `autoResumeDecision` (tools and Night); anchor block <- `createSchedulerSystem`.

What happens: an unanchored due date is treated as year 0. In year 1 a restored dated order reads as a year overdue during the day (window closed, high sort urgency, overdue days ~365), but the Night pass sees `now >= due` and writes `dueYearIndex = currentYearIndex`, which pushes the deadline a full year forward. The same order can be cancelled by a tool before Night and kept by the Night pass.

Expected: a due date has one stable year from creation to settlement.

Fix: require `dueYearIndex` whenever `dueDay` is non-null, and stamp it at creation from the creating clock. On restore, if missing, infer it once and persist it. Remove the forward re-anchor in `createSchedulerSystem`; anchor at creation only.

---

## F-06 - Low - Lifecycle records without year fields never expire

Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` (lines 791-803), `src/farmbench/engine/negotiation.ts#isExpired` (lines 444-459).

Live-caller chain: `financialLifecyclesNight` (`finance/lifecycle-night.ts` lines 29-39) -> `advanceFinancialLifecycles` (`financial-lifecycle.ts` lines 214-326) -> `expireNegotiationSessions` / `ecosystemRecordExpired`.

What happens: a record with a day but no year (legacy or partially migrated state) returns `false` forever instead of expiring at or after its day. Current creation paths set the year (`ecosystem-markets.ts` line 219, `negotiation.ts` lines 421 and 658), so this is a restore/legacy defect, not a fresh-write one.

Fix: treat a missing year as year 0 in both comparators, or reject such a record at restore. Add an invariant requiring both fields together.

---

## F-07 - Low - Structure wear cadence keyed to crop-year day

Where: `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (line 21).

Live-caller chain: `createFinanceSystem` (`finance-system.ts` line 161) -> `structuresWearNight`.

What happens: `ctx.clock.day % 30` uses the crop-year day, which resets at the boundary. Wear falls on days 30..360 of year 0, then day 30 of year 1, a 35-day gap, and the cadence stays offset from the absolute calendar.

Fix: use `absoluteRunDay(ctx.clock.yearIndex, ctx.clock.day) % 30 === 0` so the cycle is continuous.

---

## F-08 - Low - Complaint-notice dedupe window is year-blind

Where: `src/farmbench/engine/community.ts#applyWildlifeNightComplaints` (line 1548), `#applySecurityNightComplaints` (line 1599), causal complaint path (line 1705).

Live-caller chain: Night composer `communityComplaintsNight` (`finance/lifecycle-night.ts` lines 13-27) -> `applyCommunityComplaintEvents` (`community.ts` line 1638) -> these helpers.

What happens: `(notice.day ?? 0) > clock.day - 7` ignores `notice.yearIndex`. For the first seven days of year 1 the threshold is <= 0, so any historical notice from any year suppresses a new complaint.

Fix: compare on `absoluteRunDay(notice.yearIndex ?? clock.yearIndex, notice.day) > absoluteRunDay(clock) - 7`.

---

## F-09 - Low - Night TTL check bypasses the single comparator; overdue cap uses a different boundary rule

Where: `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` (lines 99-101), `src/farmbench/engine/scheduler/index.ts` Night stale cancel (lines 2354-2359), `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` (lines 550-559).

Live-caller chain: `isPastAutoCancelThreshold` <- `autoResumeDecision` and `engine/automation.ts` line 614; the Night stale path compares the constant directly.

What happens: the doc says `isPastAutoCancelThreshold` is the single comparator shared by the Night path and `autoResumeDecision`; the Night path does not call it. Semantics also differ between the two 21-day caps: pause cancels at `>= 21`, overdue cancels at `> 21` (22 days).

Fix: call `isPastAutoCancelThreshold` in the Night path, and decide one boundary rule (`>= 21`) for both caps.

---

## F-10 - Low - Machine hold is off-by-one and is re-bound before the resume decision

Where: `src/farmbench/engine/scheduler/carry-over.ts#isStale` (lines 388-397), `#reassignStaleMachine` (lines 423-442), `src/farmbench/engine/scheduler/index.ts#resumeWeatherPausedOrders` (lines 1734-1764), `src/farmbench/engine/observe.ts` remaining-days view (lines 3766-3768).

Live-caller chain: `isStale` <- `releaseStaleMachine` (Night) and <- `reassignStaleMachine` (scheduler tick, day or Night).

What happens: `isStale` uses `>` so the machine is released on the sixth day, while the observation reports `machineHoldRemainingDays = MACHINE_HOLD_DAYS - age` = 0 at age 5. Then `resumeWeatherPausedOrders` immediately gives a free machine back to the same stale paused order before `autoResumeDecision` decides whether it can resume; if the decision is `hold`, the machine stays bound another night. Under scarcity this defeats the hold cap.

Fix: use `>=` if the constant means five days; compute the view with the same comparator; move machine handover after a `resume` decision.

---

## F-11 - Low - `stale` flag is never cleared on resume

Where: `src/farmbench/engine/scheduler/work-orders.ts#resumeWorkOrder` (lines 837-862), surfaced at `src/farmbench/engine/observe-views.ts` line 4848.

Live-caller chain: `resume_work_order` tool (`tools/registry/scheduler.ts` line 1452) and Night resume (`applyResumeDecisionPlan`) -> `resumeWorkOrder`.

What happens: `resumeWorkOrder` spreads the order and clears pause fields but keeps `stale: true`; an active order keeps reporting stale in `get_observation`.

Fix: delete `stale` in `resumeWorkOrder` and `activateWorkOrder`, or derive it from the binding instead of storing it.

---

## F-12 - Low - `sunkCostCents` is always zero; cancellation ledger branch is dead

Where: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (lines 662 and 697), `#applyResumeCancel` (lines 750-796).

Live-caller chain: `autoResumeDecision` <- tool resume/activate paths and Night plan; `applyResumeCancel` <- both.

What happens: every cancel decision returns `sunkCostCents: 0`, so the `cost > 0` ledger branch never posts, and the tool output advertises a number that is always 0.

Fix: compute the actual unrecovered cost of the order (seed, fuel, wear postings) at cancellation, or remove the field from the decision and tool contract.

---

## F-13 - Low - Pause-kind helpers have no production caller; pause tool hard-codes operator

Where: `src/farmbench/engine/scheduler/carry-over.ts#pausedKindForReason` and `#isPausedKind` (lines 295-315), `src/farmbench/tools/registry/scheduler.ts#pause_work_order` (lines 487-493).

Live-caller chain: none in production. `pause_work_order` passes the literal `'operator'`; only `tests/unit/w3-power.test.ts` imports the helpers.

What happens: the comment "Pause tools use this, never a literal" is false, and a reason containing "weather" still produces an operator pause that never auto-resumes. This may be intended for a manual pause, but then the helpers are dead code.

Fix: either call `pausedKindForReason(reason)` in the pause tool (and decide whether a manual weather pause should auto-resume) or delete the helpers and update the comment.

---

## F-14 - Low - `predictedClearTick` returns a forecast index, not a simulation tick

Where: `src/farmbench/engine/scheduler/carry-over.ts#predictedClearTick` (lines 506-521), `src/farmbench/tools/registry/scheduler.ts#resumeForecastForOrder` (lines 164-184) and `get_action_capacity` output (line 256).

Live-caller chain: `get_action_capacity` -> `predictedClearTick`.

What happens: `resumeForecastForOrder` builds entries with `tick: index` (0-6), and `predictedClearTick` returns that index. The tool labels it `predictedClearTick`, which reads as a clock tick. It is really "the first forecast day offset that clears the gates".

Fix: rename the field to `predictedClearInDays`, or convert to `state.clock.ticks + offset * PHASES_PER_DAY`.

---

## F-15 - Low - Planting-deadline `daysUntil` does not wrap at the year boundary

Where: `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` (lines 305-338, `daysUntil` at 329).

Live-caller chain: `deadlineObservation` (`work-order-planning.ts` line 345) <- `src/farmbench/tools/registry/finance.ts` line 1171.

What happens: `daysUntil: window.finalPlantingRunDay - state.clock.day` goes negative after the final planting day instead of pointing at the next cycle. In a multi-year run this reports an expired deadline for a window that reopens next year.

Fix: compute on absolute days and wrap: `(absoluteRunDay(yearIndex, finalPlantingRunDay) - absoluteRunDay(clock) + 365) % 365` with an explicit expiry flag.

---

## F-16 - Low - `canResumePausedOrder` is published with no production caller

Where: `src/farmbench/engine/commercial-helpers.ts#canResumePausedOrder` (lines 84-116), re-exported by `src/farmbench/public/engine.ts` line 350.

Live-caller chain: none in production; tests only (`tests/unit/engine/commercial-helpers.test.ts`). It also builds a probe order cast as `WorkOrderState` without `pausedYearIndex`, relying on the fallback in F-02.

Fix: give it a caller (for example a read-only resume pre-check) or stop publishing it, and add the missing field to the probe.

---

## What was checked and found working

- Constants match the docs: 5 hold days, 21 pause days, 7 bump budget, 21 overdue days (`carry-over.ts` lines 86-117).
- All auto-resume callers pass `(currentDay, currentYearIndex)` rather than a bare crop-year day: `resumeContextFor` (`tools/registry/scheduler.ts` lines 1545-1568) and the three Night contexts (`scheduler/index.ts` lines 1831, 1933, 2466).
- `absoluteRunDay` is continuous across the boundary (`core/calendar.ts` lines 78-86) and `clock.ticks` is monotonic (`engine/clock.ts` lines 99-131).
- Lifecycle comparators with year fields sort year 0 day 365 before year 1 day 1 (`options.ts`, `negotiation.ts`, `ecosystem-markets.ts`, `lease-engine.ts`).
- `financialLifecyclesNight` has a live caller in the Night composer (`finance-system.ts` line 160) and the ecosystem-program seam is forwarded.
- The agent-visible carryover block reports pause age, machine-hold remaining, overdue days/bumps/cap, auto-cancel days and window state (`observe.ts` lines 3749-3784).
