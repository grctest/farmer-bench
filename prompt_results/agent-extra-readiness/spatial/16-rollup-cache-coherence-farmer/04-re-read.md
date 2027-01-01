# Stage 4 — Re-read

**Question:** does the next read recompute the changed zone mean instead of
returning the stale value?

## What the design says

- `lat.md/spatial-realism.md#Parallel determinism and caching`: a version bump
  clears entries; the next call recomputes `zoneMean` once and stores it at the
  new version.

## What the code does

- `cachedZoneMean` builds the key from the *current* `cache.version`, so the
  pre-bump key can never hit after `markRollupDirty`
  (`rollup-cache.ts#cachedZoneMean`, line 174).
- `staleZoneMean` (line 198) exposes the previous generation for readouts; it
  is export-only and is not called by any non-test code.

## Evidence

- Probe 2 (mechanics): mutating the raster without a bump still returned the
  stale `120` while `zoneMean` returned `160` — proving invalidation is
  load-bearing. After `markRollupDirty`, `cachedZoneMean` recomputed `160` and
  `staleZoneMean` returned `{ value: 120, version: 0 }`.
- Probe 3 (live dispatcher loop): pre-dirty-tick cached `Z-01` moisture was
  `138.22602106565958`; after the forced hail day and version bump it read
  `135.12604547972208`, exactly equal to a fresh `zoneMean(...)`
  (`coherent: true`, `valueChanged: true`).

## Verdict for this stage

**Working.** No stale memoized mean survives a dirty tick.

## Fix

None for coherence. If the agent should be able to compare stale vs fresh, add
the `staleZoneMean` value to `get_grid_status.liveGrid.cache` (currently
unused outside tests).

## Implementation status (2027-01-01)

**No coherence change; readout added.** `staleZoneMean` is now a live caller
(`staleZoneMoistureMm` on `get_grid_status`) and the cached qDay readout
recomputes after a bump (F5). Evidence: probe 2 and probe 3
(`coherent: true`, `valueChanged: true`).
