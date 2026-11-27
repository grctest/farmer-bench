# Stage 2 — Pause an order

## Question

Can the agent pause a work order before day 365 and have its TTL accumulate correctly toward `AUTO_CANCEL_PAUSED_DAYS`?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume`: "Paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules." `carry-over.ts:322-329` documents the re-validation order: the 21-day cap cancels first (booking sunk cost), a closed window cancels, an operator pause is held, unmet gates hold, only then resume. `lat.md/scheduler.md#Work orders` names `createWorkOrder`, `advanceWorkOrder`, and `completeWorkOrder` as the mutation path.

## What works

- With `--seed 1` the public dispatcher path `start_work_order` → `activate_work_order` → `pause_work_order` → `set_resume_conditions` all returned `OK` (probe `created`, `activated`, `paused`, `setGates`). `WO-001` was created `proposed`, activated to `active` on `utility_tractor_75` with `W-owner`, then paused at `0:350` with `pausedDay: 350`, `pausedYearIndex: 0`.
- `get_work_order_resume` is reachable and read-only (`scheduler.ts:846-918`); at `0:350` it returned `action: hold`, `decisionCode: WORK_ORDER_PAUSED`, `autoCancelPausedDays: 21` — the "operator pauses are never auto-resumed" rule is live.
- `pauseWorkOrder` persists both day coordinates (`work-orders.ts:547-548`), so nothing is lost in the record itself.

## What is broken or missing for an AI agent

- `pausedDays(order, currentDay)` (`carry-over.ts:155-161`) computes `Math.max(0, currentDay - order.pausedDay)` from a single crop-year day. The stored `pausedYearIndex` is never read by the helper. The helper probe (pause `0:358`, evaluate `1:7`) returned `pausedDays: 0` against a true 14 days.
- The night auto-cancel check in `src/farmbench/engine/scheduler/index.ts:1029-1036` is even more direct: `completedClock.day - carried.pausedDay >= AUTO_CANCEL_PAUSED_DAYS`. After the boundary this is negative. In the end-to-end probe, `WO-001` paused at `0:350` had a true 42 days elapsed at `1:27` but raw subtraction `-323`; it was still `paused_operator`, never cancelled.
- Both `autoResumeDecision` tool callers pass the resetting day: `tools/registry/scheduler.ts:899` (`currentDay: state.clock.day`) and `:1030` (same). The night re-validation at `index.ts:1099` passes `currentDay: completedClock.day`. The cap in `autoResumeDecision` (`carry-over.ts:343-350`) therefore cannot see cross-year age.
- The pause tool reports no remaining TTL; the agent only learns the constant `21`, not that 42 days have elapsed.

## Fix

1. Change `pausedDays(order, currentDay)` to accept a full clock coordinate, or add `pausedDaysAbsolute(order, yearIndex, day)` using `absoluteRunDay` / the cross-year pattern already present in `intercropping.ts:215`; keep `pausedYearIndex` as the source year.
2. Update `index.ts:1032` to compare absolute days so the 21-day auto-cancel fires at the right time on both sides of the boundary.
3. Change `scheduler.ts:899` and `:1030` to `currentDay: absoluteRunDay(state.clock.yearIndex, state.clock.day)` and `index.ts:1099` to the completed clock's absolute day.
4. Add a `pausedDaysRemaining` field to the `get_work_order_resume` result so an agent can decide whether to re-plan.

## Evidence citations

`carry-over.ts:155-161,330-350`; `work-orders.ts:527-549`; `scheduler/index.ts:1029-1036,1098-1104`; `tools/registry/scheduler.ts:846-918,898-902,1029-1034`; probes `created/activated/paused/setGates`, `beforeBoundary`, `afterBoundary`, `helpersAtCropYearDay7`.
