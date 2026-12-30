# 04 — Failure trigger

## Question

Does a mid-batch failing step abort deterministically and skip later calls?

## What the implementation does

- `invokeToolCore` (`src/farmbench/runner/dispatcher.ts`, line 1124) classifies
  failures deterministically: schema/guard rejections return a rejected
  envelope without committing state; a thrown domain error becomes
  `VALIDATION_ERROR`; a programming fault becomes `HARNESS_ERROR` and is
  appended to `session.harnessErrors`.
- Failure keys are `name:canonicalHash(args)`; identical failing calls increment
  `failureCounts`, and the third identical failure adds the key to
  `lockedCalls` and answers `LIMIT_REACHED` with `lockedUntilPhase: 'next
  phase'`. The key is order-insensitive because it hashes canonical JSON.
- **The batch loop does not branch on `result.ok`.** `invokeBatch` iterates
  every call (`for (const call of calls)`) and pushes each result; there is no
  `break`, `return`, or restore on failure.
- The only whole-batch refusals are structural and happen before any call runs:
  a misplaced `end_phase`/`end_day`
  (`PHASE_ADVANCEMENT_NOT_FINAL`) and a batched certification exam
  (`VALIDATION_ERROR`). Those emit N rejection envelopes and skip every call
  deterministically.

## Probe evidence

`probes/probe-intra-batch-rollback.seed1.out`:

- `batchResults`: `[OK, VALIDATION_ERROR, OK]`.
- The failing middle step did not stop the batch: the later
  `start_work_order(mulch)` created `WO-002`.
- `observations.failedStepSkippedLaterCall = false`,
  `observations.batchAbortedOnFailure = false`.
- Pre-batch work orders `0`; post-batch work orders `2` — nothing was rolled
  back.

## What is broken or missing

If the intended contract is "a failed step aborts the batch deterministically
and later calls are skipped and rolled back", the live code does the opposite:
it continues and commits later effects on top of the earlier ones. Even a
failure that returns a typed envelope is treated as ordinary per-call feedback
(`lat.md/tools.md#Dispatcher sessions` documents that "one rejection never
discards the others' effects"), and the provider loop
(`src/farmbench/providers/session.ts`) continues the round unless the phase
closed or the clock moved.

## Fix

In `invokeBatch` (`src/farmbench/runner/dispatcher.ts#invokeBatch`):

1. Track the first failed envelope while iterating.
2. On failure, call `restoreSessionMutable(session, snapshot)` to undo mutations
   from earlier steps (see F1 in [findings-and-fixes.md](findings-and-fixes.md)).
3. Emit rejection envelopes for the remaining calls (for example
   `SKIPPED_AFTER_FAILURE`) so the N-calls-in / N-envelopes-out contract still
   holds, and set `failedIndex` / `rolledBack` on the failed receipt.
4. Alternatively, if independent-call semantics is the intended product,
   remove the batch-rollback claim from `lat.md/runner-internals.md` and the
   unused `rolledBack` / `failedIndex` fields so the contract is honest.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`.
- Outcome: failure classification is deterministic; **abort-and-skip is not
  implemented** (finding F2).

