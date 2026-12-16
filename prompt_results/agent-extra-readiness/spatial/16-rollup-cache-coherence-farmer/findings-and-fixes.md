# Findings and fixes — rollup cache coherence

Verdict **READY-WITH-GAPS**: invalidation is correct for the cached reader, but the cache is off
the settlement path and one raster-write path does not bump it.

## F1 [Medium] The rollup cache is not on the settlement path

- **Where:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup` (:177-196) has no caller outside `tests/unit/parallel-rollup-cache.test.ts`; `#cachedZoneMean` (:153-170) is called only from `src/farmbench/tools/registry/grid.ts:72`. Settlement computes `qDayRollup` directly at `src/farmbench/engine/spatial/grid-tick.ts:1421`.
- **Why:** the documented "memoized zone means" neither accelerates nor can corrupt settlement; it is an observability-only cache, despite being described as the scheduler hookup.
- **Fix:** call it from the Night close, or document it as observability-only and drop `cachedFieldRollup`.
- **Evidence:** source-verified (grep of callers).

## F2 [Medium] Night zone-commit deltas write rasters without bumping the cache

- **Where:** `grid-tick.ts:1586-1592` applies deltas with `markDirty: false` and ignores the return; `rasterChanged` is only set at `:1691,1734`, and the bump is gated on it at `:1755-1763`.
- **Why:** a memoized mean of an affected layer could survive a real raster write; currently only moisture is memoized and is unaffected, so the bug is latent.
- **Fix:** mark `rasterChanged` when the Night delta application changes a layer.
- **Evidence:** source-verified.

## F3 [Low] Zone commits bump every live cache

- **Where:** `rollup-cache.ts#notifyZoneCommits` (:210-214) from `scheduler/index.ts:1192`.
- **Why:** over-invalidation across sessions (values stay correct).
- **Fix:** pass the owning cache/world.
- **Evidence:** source-verified.

## F4 [Low] `get_field_status` does not publish zone means or cache version

- **Where:** `tools/registry/observability.ts` field status vs `tools/registry/grid.ts:60-115`.
- **Fix:** add the persisted `qDayByZone`/`fieldQDay` and cache stats to the field status.
- **Evidence:** source-verified.

## F5 [Low] No tick-driven coherence test

- **Where:** `tests/unit/parallel-rollup-cache.test.ts` exercises the cache directly; no test drives a grid tick then asserts a bump.
- **Fix:** add the warm → tick → re-read test.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** a bump clears entries and increments version/bumps (`rollup-cache.ts:79-85`).
- **source-verified** keys embed version, grid identity and strip signature, and a hit requires a matching version (`rollup-cache.ts:111-125,153-170`).
- **source-verified** the grid tick bumps the session cache when rasters change (`grid-tick.ts:1755-1763`).
- **source-verified** qDay zone means reach NAV through `zoneCropValues` (`realism/zone-nav.ts:34-50`; `scoring.ts:1467`).
