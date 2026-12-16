# Stage 7 — Batch probe

Question: can a mutation slip through inside a batch that is otherwise allowed?

## What works

- **source-verified** `runner/dispatcher.ts#invokeBatch` (dispatcher.ts:1765-1810) iterates the
  calls and awaits `invokeToolInternal` for each one, so every atomic call re-enters the full
  admission, declared-phase, Night, prerequisite, bankruptcy and availability gates. No one-time
  check is inherited.
- **source-verified** `end_phase`/`end_day` must be the final batch call
  (`PHASE_ADVANCEMENT_NOT_FINAL`), and certification exams are isolated, so a batch cannot
  advance the clock mid-list and then mutate in a new phase.
- **source-verified** each call's result is appended independently; a rejection does not discard
  the other calls' effects, and the round budget is re-checked per call.

## Gaps

None found for the Night gate. (A batch can partially succeed, which is documented behavior.)

## Fix

None.
