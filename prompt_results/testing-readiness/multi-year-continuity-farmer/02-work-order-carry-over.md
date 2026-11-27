# 02 — Work-order carry-over and resume

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/scheduler.md#Carry-over and resume`: paused/overdue orders carry with bounded auto-cancel and explicit resume rules.

## Observed implementation

- `src/farmbench/engine/scheduler/carry-over.ts:27` — `MACHINE_HOLD_DAYS = 5`; `:30` `AUTO_CANCEL_PAUSED_DAYS = 21`; `:48` `OVERDUE_AUTO_CANCEL_DAYS = 21`; `:57` `OVERDUE_BUMP_CAP = 7`.
- `src/farmbench/engine/scheduler/carry-over.ts:39-41` — `isPastAutoCancelThreshold(daysPaused)` uses `>=`, and the comment at `:32-38` states this is the single comparator shared by the Night stale-cancel path and `autoResumeDecision`, so a pause of exactly 21 days is always cancelled.
- `src/farmbench/engine/scheduler/carry-over.ts:280-289` — `isStale` uses `pausedDays(...) > MACHINE_HOLD_DAYS` (strictly greater); stale orders lose their machine hold but stay paused for the agent to resume (`:291-300`).
- `autoResumeDecision` at `:502,651` re-validates against fresh state.

## Assessment

All four published constants and the resume decision are present and cited correctly. Because the year rollover is a continuous tick count (`clockAtTick`), paused-day arithmetic does not reset at day 365 in source. No runtime probe confirmed a carried-over paused order across the boundary.
