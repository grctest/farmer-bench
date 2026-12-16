# Stage 4 — Auto resume

Question: does `autoResumeDecision` resume only when conditions and bounds allow?

## What works

- **source-verified** `autoResumeDecision` (carry-over.ts:640-748) checks, in order: pause age
  vs the 21-day cap (cancel), work-window hold (smoke/lightning/trafficability) with restart
  delay, closed agronomic window (cancel), plow obligation hold, operator pauses never
  auto-resume, missing/failed gates (hold), operator availability (hold), else resume.
- **source-verified** live callers: the Night resume pass (`scheduler/index.ts:1837,1938`) and
  the scheduler tool (`tools/registry/scheduler.ts:403`), plus `applyResumePlan` helpers
  (`carry-over.ts:756,805`).
- **source-verified** a resume decision is applied by `resumeWorkOrder` only after the decision
  returns `resume` (`scheduler/index.ts:1854-1862`).

## Gaps

- **Confirmed seam (classification):** a non-paused order passed here throws
  `TypeError('cannot re-validate a ... work order')` (carry-over.ts:648), which the tool
  boundary classifies as `HARNESS_ERROR`, not a domain refusal.
- `allowOperatorResume` is supplied by engine call sites; the tool path relies on the default, so an operator pause is held by design.

## Fix

- Throw `FarmBenchError('VALIDATION_ERROR', ...)` for the non-paused input.
