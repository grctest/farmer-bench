# Stage 6 — Resume decision

Question: confirm a scheduler tool calls `autoResumeDecision` and passes a monotonic day, not a crop-year day.

## What works

- `src/farmbench/engine/scheduler/carry-over.ts#autoCancel` logic inside `autoResumeDecision` computes `daysPaused = pausedDays(order, context.currentDay, context.currentYearIndex)` and cancels at `isPastAutoCancelThreshold` (>= 21) (source-verified, lines 640–680).
- Live callers pass the monotonic clock year index: the scheduler tool `resumeContextFor` sets `currentDay: state.clock.day` and `currentYearIndex: state.clock.yearIndex` (`src/farmbench/tools/registry/scheduler.ts` lines 1538–1557), and the Night pass passes `completedClock.day/yearIndex` (`scheduler/index.ts` lines 1837, 1938).
- `absoluteRunDay` validates the day is 1..365 before converting.

## What is broken or missing

- Only the legacy-order fallback (F1) can lose days; the live callers are correct.

## Evidence

- Source-verified: `carry-over.ts`; `tools/registry/scheduler.ts` lines 395–410, 1215–1225, 1378–1390, 1538–1557; `scheduler/index.ts` lines 1837, 1938.
