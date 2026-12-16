# Stage 3 — Batch execute

Question: does `invokeBatch` apply each step through the tool path in order?

## What works

- **source-verified** `runner/dispatcher.ts#invokeBatch` (:1765-1875) rejects `end_phase`/`end_day`
  that is not last (`PHASE_ADVANCEMENT_NOT_FINAL`) and isolated certification exams, then
  snapshots the session and loops the calls in array order:
  `await invokeToolInternal(session, call.name, call.args, call.callId, false)`.
- **source-verified** each step therefore re-enters the full guard chain (admission, phase,
  Night gate, validation, handler) and its effects are visible to later steps, as the inline
  comment states.
- **source-verified** the results array preserves per-call envelopes and dedupe metadata.

## Gaps

- There is **no cap on the number of calls per batch**, although `lat.md/tools.md:23` claims a
  `MAX_TOOL_CALLS_PER_ROUND` (12) cap and that constant exists nowhere in `src/` or `tests/`
  (grep is empty). A provider can submit arbitrarily many calls in one batch.

## Fix

- Add `export const MAX_TOOL_CALLS_PER_ROUND = 12` to `runner/limits.ts` and reject an over-long
  batch at the top of `invokeBatch`, or correct the doc.
