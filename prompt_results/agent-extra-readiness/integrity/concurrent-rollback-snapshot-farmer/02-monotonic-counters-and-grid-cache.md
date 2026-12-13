# Stages 3-4 - Monotonic counters and grid/cache

Lens: do failure counts and locked calls stay monotonic across a restore, and is the grid
deep-copied with the roll-up cache cleared?

## Stage 3 - Monotonic counters

**What the code does.** On restore (`session-snapshot.ts:124-135`):

```
for (const [key, count] of session.failureCounts)
  if ((snapshot.failureCounts.get(key) ?? 0) < count) snapshot.failureCounts.set(key, count);
for (const key of session.lockedCalls) snapshot.lockedCalls.add(key);
session.failureCounts = snapshot.failureCounts;
session.lockedCalls = snapshot.lockedCalls;
```

The comment states the intent: a failed batch must not erase the strikes it just earned, or
three failing batches never reach the 3-strike `LIMIT_REACHED` lock. Locked calls can only grow.
`idempotency` is restored from the snapshot copy (dropping envelopes from the failed batch), and
`roundsUsed` is restored from the snapshot before the batch's one round is re-charged by
`invokeBatch` (`dispatcher.ts:1748-1756`).

**Verdict.** Works. No finding.

## Stage 4 - Grid and cache

**Grid deep copy.** `cloneGridStore` (`:58-64`) clones each `GridFieldEntry`:
`structuredClone(entry.field)` (typed arrays preserved), a new `DirtyChunks` with restored chunk
state (`:45-51`), sliced thermal arrays, and a cloned zone-index cache. On restore the live
store is cleared and repopulated with the snapshot entries (`:141-144`), so the restored grid
does not alias the pre-batch live entries for the field data. The entries themselves are the
snapshot's clones; a later mutation of a restored entry would mutate the snapshot, but the
snapshot is discarded after the batch.

**Roll-up cache.** Entries are cleared on restore (`:147`) because they may refer to
rolled-back rasters. `rollupCacheStats` (`engine/spatial/parallel/rollup-cache.ts:104-...`)
exposes `hits`, `misses`, `bumps`, `lastBumpReason` and per-scope stats; those counters are not
restored and keep their post-batch values (CR-05). `GridWorld.lastStats` is likewise not
restored. Both are diagnostics only.

**Verdict.** Works: correctness (entries) is restored; telemetry is not.
