# Stage 5 — Restore

Question: does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?

## What works

- **source-verified** `session-snapshot.ts#restoreSessionMutable` (:102-160) restores every
  captured field: `run`, flags, round counters, `roundsByPhase`, reflection fields, tracker,
  failure counts/locked calls (with a deliberate monotonic merge so a failed batch keeps its
  strikes), idempotency, transcript lengths, grid store (clear + refill), rollup cache clear,
  `lastReflectionResolved`, `toolNameCache`, `snapshotCache = null`, and truncates the run store
  to the checkpoint via `session.persistence.store.truncateRunAfter`.
- **committed-artifact** `tests/unit/zz-todo-v3-contracts.test.ts:230-255` exercises
  snapshot → mutate → restore.

## Gaps

- **No production caller.** `restoreSessionMutable` is imported in `dispatcher.ts:107` but never
  invoked; the only callers are the contract test. `invokeBatch` calls
  `snapshotSessionMutable` (:1799) and then only reads `snapshot.run`,
  `snapshotPhaseFor(snapshot)`, `snapshot.roundsUsed` and `snapshot.idempotency` for
  bookkeeping. A published restore with no live caller is exactly the prompt's defect.
- The restore does not revert `callIdFingerprints` or `harnessErrors`, which the snapshot does
  not capture (stage 2), so even a wired restore would leave call-id conflicts and harness
  faults behind.

## Fix

- Call `restoreSessionMutable` on the first failed step once the batch contract is fixed; add
  the missing seams to the snapshot first.
