# Stage 1 - Orientation

## What this stage is for

Before any boundary probe, establish the exact quantities the lens tracks and whether each is exposed, reachable and functional through the public tool surface:

- paused-order TTL (`AUTO_CANCEL_PAUSED_DAYS`)
- overdue priority bump and its cap (`OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`)
- machine hold (`MACHINE_HOLD_DAYS`)
- calendar-keyed lifecycle records advanced by `financialLifecyclesNight`

Design intent comes from `lat.md/scheduler.md#Carry-over and resume`, `lat.md/finance-night.md#Lifecycle and structure wear` and `lat.md/core-primitives.md#Calendar`.

## Inventory and reachability

| Quantity | Definition | Value | Live caller chain | Reachable by an agent? |
| --- | --- | --- | --- | --- |
| `MACHINE_HOLD_DAYS` | `src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS` | 5 | `isStale` -> `releaseStaleMachine` from `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` Night block; also read by `src/farmbench/engine/observe.ts#carryoverObservation` | Yes, via `pause_work_order` |
| `AUTO_CANCEL_PAUSED_DAYS` | `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` | 21 | Night stale-cancel in `createSchedulerSystem`; `isPastAutoCancelThreshold` in `autoResumeDecision`; reported by `get_work_order_resume` | Yes |
| `OVERDUE_BUMP_CAP` | `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP` | 7 | Night overdue policy in `createSchedulerSystem`; `carryoverObservation` reports `overdueBumps`/`bumpCap` | No - see F-01 |
| `OVERDUE_AUTO_CANCEL_DAYS` | `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS` | 21 | `overdueCancelDue` from `createSchedulerSystem` | No - see F-01 |
| Pause TTL clock | `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` | - | Night block, `autoResumeDecision`, `observe.ts#carryoverObservation`, `get_action_capacity` forecast | Yes, with year index caveat (F-02) |
| Lifecycle sweep | `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` | - | `src/farmbench/engine/finance-system.ts#createFinanceSystem` line 160 | Yes, indirectly through market/lease tools |

## What works

- The constants match the docs: 5 hold days, 21 pause days, 7 bump budget, 21 overdue days (`carry-over.ts` lines 86-117).
- Every documented helper in the carry-over section has a live production caller except the two pause-kind mappers (F-13). `plowObligationResumeDecision`, `cancelParityKindForOrder` and `isPausableCancelKind` are called from `autoResumeDecision` itself.
- The agent-visible `carryover` block (`src/farmbench/engine/observe.ts#carryoverObservation`, attached to `get_observation`) publishes `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays` and `windowOpen`, so age and caps are observable when they exist.
- `absoluteRunDay` is a continuous coordinate: `yearIndex * 365 + day - 1` (`src/farmbench/core/calendar.ts#absoluteRunDay`), so day 365 of year 0 and day 1 of year 1 are adjacent.

## What is broken or missing for an agent

- **F-01**: a work order can never become overdue. No tool or engine writer sets `WorkOrderState.dueDay`; every `createWorkOrder` caller was traced (see `04-overdue-bump.md`). The bump cap and overdue auto-cancel therefore cannot change a decision in a normal run.
- **F-04**: the default attempt horizon is exactly 365 days (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`), and the attempt loop stops at absolute day 365 (`src/farmbench/season/attempt.ts` lines 487-491 and 566-571), which is year 1 day 1. No Night with `yearIndex === 1` runs unless the operator passes `--days >= 366`.
- **F-02**: `pausedDays` falls back to `currentDay - pausedDay` when `pausedYearIndex` is absent (`carry-over.ts` lines 374-379), so restored/legacy paused orders restart their TTL at the boundary.
- **F-09**: the Night stale-cancel path compares `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` directly (`scheduler/index.ts` line 2357) instead of calling `isPastAutoCancelThreshold`, contradicting the doc's "single comparator" claim.

## Fixes

1. Give work-order creation a due-date producer, or delete the overdue branch (F-01).
2. Backfill `pausedYearIndex`/`dueYearIndex` on restore and assert the pairing in invariants (F-02, F-05).
3. Add a multi-year carryover scenario to the standard season matrix so the boundary is exercised (F-04).
4. Route the Night check through `isPastAutoCancelThreshold` (F-09).

## Cross-references

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/finance-night.md#Lifecycle and structure wear`
- `lat.md/core-primitives.md#Calendar`
