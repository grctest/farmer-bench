# Stage 6 — Resume decision

Question: does `autoResumeDecision` follow bounded resume rules instead of a generic cancel?

## What works

- **source-verified** `autoResumeDecision` (carry-over.ts:640-748) returns one of `resume`,
  `hold` (with a code and enabling tool) or `cancel` (with a sunk-cost amount), in a fixed order:
  TTL cancel, work-window hold, window-closed cancel, plow-obligation hold, operator-pause hold,
  gate hold, operator-availability hold, resume.
- **source-verified** the Night resume pass and the scheduler tool are the live callers
  (`scheduler/index.ts:1837,1938`; `registry/scheduler.ts:403`), and `resumeWorkOrder` runs only
  after a `resume` decision (`scheduler/index.ts:1854-1862`).
- **source-verified** `applyResumeCancel` books the priced sunk cost for a cancel decision
  (carry-over.ts:756).

## Gaps

- A non-paused order passed to the decision throws `TypeError` (carry-over.ts:648), classified as `HARNESS_ERROR` at the tool boundary.

## Fix

- Throw `FarmBenchError('VALIDATION_ERROR', ...)` instead.
