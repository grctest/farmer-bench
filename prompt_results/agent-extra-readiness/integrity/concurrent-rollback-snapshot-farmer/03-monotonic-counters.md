# Stage 3 — Monotonic counters (3-strike locks)

Do failure counts and locked calls stay monotonic so the 3-strike lock survives a restore?

## Contract

`lat.md/runner-internals.md#Session snapshots and perturbation`: "Restore deliberately makes
failure counts and locked calls monotonic — a failed batch must not erase the strikes that just
earned the 3-strike `LIMIT_REACHED` lock."

`lat.md/runner-internals.md#Guards, limits, and validation`: three-strike failures publish
`clearingPhase` and `expectedRecoveryTick`, and `sessionOperatorTelemetry` exposes active and
impending `phaseLocks`.

## Source

`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (lines 126–142) merges the live
maps into the snapshot before assigning:

```ts
for (const [key, count] of session.failureCounts) {
  if ((snapshot.failureCounts.get(key) ?? 0) < count) snapshot.failureCounts.set(key, count);
}
for (const key of session.lockedCalls) snapshot.lockedCalls.add(key);
```

Strike production lives in `src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1190–1207
and 1740–1746): unknown tools lock at the third attempt; in-tool failures increment the count and
lock at `count >= 3`; a successful call deletes its chance. Phase advancement clears both maps
(lines 1544–1545, 1700–1701, 1727–1728).

## Fixed-seed probe (`probes/probe-rollback.seed1.out`, `runtime-probed`)

| Step | Observed |
|---|---|
| After 1 failed batch call | `no_such_tool_xyz` count = 1 |
| Three more failed attempts | count = 2 and `lockedCalls` contains the key; 4th call returns `LIMIT_REACHED` |
| `restoreSessionMutable(session, beforeStrikes)` | count stays 2, `lockedCalls` keeps the key, `thirdCallLocked:true` |

This matches the contract: restoring a snapshot does **not** hand back the strikes.

## What works

- Failure counts and locked calls are monotonic across restore.
- The lock is visible in `phaseLocks` telemetry with `failureCount` and recovery phase/tick.
- Phase change clears the strikes (intended: lock lasts for one phase).

## What is broken or missing

- `restoreSessionMutable` achieves monotonicity by mutating the captured snapshot's
  `failureCounts`/`lockedCalls` maps. A snapshot is therefore not reusable as a pure pre-batch
  image: restoring it twice keeps strikes from middle states, and any caller holding the snapshot
  sees it changed.
- Because rollback is not wired (see [02-mutable-seam-coverage.md](02-mutable-seam-coverage.md)),
  this monotonic logic is only exercised by tests, not by live batches.
- A failed batch that triggers a lock currently leaves the lock in place and also keeps the
  sibling success (no rollback), which is the intended independent-batch behavior but is not
  disclosed to the agent.

## Fix

Copy before merging (`const counts = new Map(snapshot.failureCounts)`), merge live strikes into
the copy, and assign the copy to `session.failureCounts`; leave the captured snapshot untouched.
Document that snapshots are single-use if that is preferred.

