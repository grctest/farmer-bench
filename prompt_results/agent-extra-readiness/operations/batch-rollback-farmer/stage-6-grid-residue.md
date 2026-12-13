# Stage 6 - Grid residue

## Snapshot clone

`cloneGridStore` (`session-snapshot.ts:55`) -> `cloneGridEntry` (`:38`). For each `GridFieldEntry` (`grid-tick.ts:164`) it:

- clones the SoA field with `structuredClone(entry.field)` (`:44`),
- rebuilds `DirtyChunks` and restores its chunks so the prototype and dirty bookkeeping survive (`:39-40`),
- slices `thermalUnweighted` / `thermalCount` (`:46-47`),
- deep-clones `zoneIndexCache` when present (`:48-50`),
- spreads the remaining scalar fields (`checksum`, `lastNightClosed`, `lodWarned`, `zoneIndexCacheKey`, `cellM`, `seed`).

## Restore

`restoreSessionMutable` clears the live store and re-inserts the cloned entries, then clears `gridWorld.rollupCache.entries` (`session-snapshot.ts:141-147`) so a memoised roll-up cannot reference a raster from the rolled-back version.

## What works

- This is a real deep clone of every mutable raster member of `GridFieldEntry`; a naive `structuredClone(store)` would lose the `DirtyChunks` prototype. The regression test exercises exactly that (`tests/unit/runner/invoke-batch-rollback.test.ts:61-102`).
- Clearing the roll-up entries is correct because the cache is keyed by grid identity/version; stale entries would otherwise serve old cells.

## What is missing

- `GridWorld.lastStats` (`grid-tick.ts:306`) is mutable and not restored (diagnostics only) - finding F3.
- The roll-up cache's `version/hits/misses/bumps/lastBumpReason` (`parallel/rollup-cache.ts:37-41`) are not restored, only `entries`; since entries are empty, correctness is unaffected.

## Not verified at runtime

The raster-level residue was not re-probed in this batch; the conclusion is source-derived from the clone/restore code above.
