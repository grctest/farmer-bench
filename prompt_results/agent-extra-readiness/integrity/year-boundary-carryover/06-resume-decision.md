# Stage 6 - Resume decision

Confirm a scheduler tool calls `autoResumeDecision` and passes a monotonic day, not a crop-year day.

## What works

- `autoResumeDecision` (`carry-over.ts:665+`) receives `ResumeDecisionContext` and computes `daysPaused` with `pausedDays(order, context.currentDay, context.currentYearIndex)` - the absolute form when the year index is supplied.
- Live callers and their arguments:
  - `tools/registry/scheduler.ts:391,1210,1373` through `resumeContextFor` (`scheduler.ts:1530-1548`), which passes `currentDay: state.clock.day` **and** `currentYearIndex: state.clock.yearIndex`, plus `windowOpen: resumeWindowOpen(order, day, yearIndex)`.
  - Night scheduler `scheduler/index.ts:1745,1848`, each passing `currentDay: completedClock.day`, `currentYearIndex: completedClock.yearIndex` and the absolute `resumeWindowOpen`.
- So every live caller passes the monotonic coordinate; the prompt's suspicion that callers might pass a crop-year day is not borne out.
- Decision order is as documented: cancel past the TTL cap, hold on an operator pause, hold on smoke/lightning/trafficability, hold on unmet gates or missing operator, then resume (`carry-over.ts:686-760`).

## What is missing

- `Y-01`: the no-year fallback remains for callers that omit `currentYearIndex`; no live caller omits it.

## Verdict

Functional: all live callers pass a monotonic day.
