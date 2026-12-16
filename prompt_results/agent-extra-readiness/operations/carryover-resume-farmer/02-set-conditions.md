# Stage 2 — Set conditions

Question: does `setResumeConditions` record conditions the agent can later inspect?

## What works

- **source-verified** `carry-over.ts#setResumeConditions` (:201) returns
  `{ ...order, resumeConditions: parseResumeConditions(input) }`, and
  `parseResumeConditions` (:154) accepts only the closed `ResumeConditions` key set with range
  checks, throwing `RangeError` for an out-of-range value.
- **source-verified** the live caller is the scheduler tool action
  (`tools/registry/scheduler.ts:1281`, with the view at `:1296` returning
  `resumeConditions: updated.resumeConditions ?? {}`), so conditions persist on the order and
  are readable afterwards.
- **source-verified** `clearResumeConditions` (:209) removes them and returns the same
  reference when absent.

## Gaps

- An invalid condition key or value throws `RangeError` from the parser; `classifyToolError`
  maps that to `HARNESS_ERROR` (tool-codes.ts:912-928), so a mistyped gate is attributed to the
  harness rather than the agent.

## Fix

- Throw `ToolInputError`/`FarmBenchValidationError` from `parseResumeConditions` so the
  boundary classifies it as `VALIDATION_ERROR` with the offending key.
