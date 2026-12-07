# Stage 6: Resume decision

Confirm a scheduler tool calls `autoResumeDecision` and passes a monotonic day, not a crop-year day.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | resume/activate/night-plan tools |
| Reachable | Yes | |
| Executed | source-verified (no probe) | |
| Effective | Yes | decision uses absolute paused days |
| Observable | Yes | tool returns the decision and reason |
| Settled/durable | Yes | cancellation applies state and ledger |
| Repeatable | Yes | single comparator |

## Trace

- `resumeContextFor` builds `{ currentDay: state.clock.day, currentYearIndex: state.clock.yearIndex, windowOpen: resumeWindowOpen(order, day, yearIndex), ... }` (`tools/registry/scheduler.ts:1527-1546`).
- `autoResumeDecision` computes `pausedDays(order, currentDay, currentYearIndex)` and cancels past `isPastAutoCancelThreshold`, then holds/cancels/resumes (`carry-over.ts:640-749`).
- Tool callers: `resume_work_order`-style paths at `scheduler.ts:392, 1207, 1370` and `get_night_resume_plan` at `1472`.
- `applyResumeCancel` books the sunk cost and notice (`carry-over.ts:759-805`).

## What works

Every caller passes the monotonic day and year, so the decision does not reset at the boundary. This stage is fully functional.

## What is broken or missing

The decision inherits the owner-pause TTL reset (F-08-1), because `daysPaused` for an owner-exhausted order is reset Nightly.

## Fix

As F-08-1.
