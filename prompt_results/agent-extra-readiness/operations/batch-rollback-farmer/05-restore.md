# 05 — Restore

## Question
Does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?

## Documented intent
`lat.md/runner-internals.md#Session snapshots and perturbation`: restore memory and store watermarks; guard counters stay monotonic within a phase.

## Source-verified trace
`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:102-160` restores scalar counters (`:106-115`), `reflectionTracker` with `Math.max` on `nextRevision` (`:116-121`), merges `failureCounts`/`lockedCalls` monotonically (`:122-134`), resets `idempotency` to the captured map (`:135`), truncates transcript and persisted length (`:136-140`), clears/rebuilds `gridWorld.store` (`:141-144`), clears `rollupCache.entries` (`:147`), restores reflection/tool-name caches (`:148-149`), nulls `snapshotCache` (`:150`), and truncates persistence to the checkpoint (`:151-159`). Live caller: `dispatcher.ts#invokeBatch:1676`.

## Runtime probe
**runtime-probed:** `--seed 1` failed batch → live state hash equal to pre-batch; debt restored to 0.

## Verdict
**WORKS for captured seams.** Failure counts/locks are intentionally monotonic, so a failed batch can contribute toward a later 3-strike lock (Low finding).

## Fix
Document the monotonic-lock side effect in the agent-facing error model (`lat.md/error-model.md`).

**Evidence:** source-verified + runtime-probed.
