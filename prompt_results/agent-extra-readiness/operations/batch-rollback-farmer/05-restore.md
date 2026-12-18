# Stage 5 — Restore

Question: does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?

## What works

- **source-verified** `runner/session-snapshot.ts#restoreSessionMutable` (:102-160) restores every
  captured field: `run`, all flags and round counters, `roundsByPhase`, reflection fields and tracker,
  `idempotency`, `transcript.length` (:136), `persistedTranscriptLength` clamped to the transcript
  length (:137-140), the grid store (clear + refill, :141-144), `rollupCache.entries.clear()`
  (:147), `lastReflectionResolved`, `toolNameCache`, `snapshotCache = null` (:150), and
  `persistence.store.truncateRunAfter(runId, checkpoint)` plus `lastCommitted = checkpoint`
  (:151-159).
- **source-verified** guard state is deliberately monotonic: larger failure counts and newly acquired
  locked calls are merged forward before reassignment (:122-134), so a failed batch still earns its
  3-strike `LIMIT_REACHED` lock. Comment and `lat.md/runner-internals.md:45` agree.
- **committed-artifact** `tests/unit/zz-todo-v3-contracts.test.ts:230-255` exercises
  snapshot → mutate → restore directly; `:1162,1167` pin the types. (No test was run here.)

## Gaps

- **No production caller.** `restoreSessionMutable` appears in `src/` only at
  `runner/session-snapshot.ts:102` (definition) and `runner/dispatcher.ts:107`, where it is a **barrel
  re-export** (`export { restoreSessionMutable, ... } from './session-snapshot.ts'`, :104-110), not a
  call. `invokeBatch` calls `snapshotSessionMutable` (:1799) and then reads only `snapshot.run`,
  `snapshotPhaseFor(snapshot)`, `snapshot.roundsUsed` and `snapshot.idempotency`. The corrected
  `lat.md/tools.md:23` now states this explicitly: "exists but is unused by the dispatcher."
  A published restore with no live caller is precisely the prompt's defect.
- The restore cannot revert the uncaptured seams of stage 2 (`callIdFingerprints`, `harnessErrors`,
  `lastCommitted` outside the checkpoint branch, `gridWorld.lastStats`), so even a wired restore
  would be partial.
- `snapshotCache` is nulled rather than restored, and `toolNameCache` is restored by reference — both
  are recomputed lazily, but a verification flag would need a digest check (see stage 7).

## Fix

- Wire `restoreSessionMutable(session, snapshot)` into `invokeBatch` at the first failed step (stage 4),
  after adding the missing snapshot fields (stage 2).
- Add a dispatcher-level probe (not run here) that mutates a grid cell + a work order in call A, fails
  call B, then asserts `run.state`, grid store, transcript length, idempotency and persisted watermark
  equal the pre-batch snapshot, with failure-count/locked-call monotonicity excepted.

## Evidence

source-verified; committed-artifact for the unit pin. No runtime probe.
