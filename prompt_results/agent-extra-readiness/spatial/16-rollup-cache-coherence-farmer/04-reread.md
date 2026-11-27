# Stage 4 — Re-read

**Verdict: PASS.** A read after a bump recomputes the changed mean rather than returning the stale value.

**Doc intent.** `lat.md/spatial-realism.md#Parallel determinism and caching`: "a version bump clears entries but never engine state"; doc `rollup-cache.ts:127-156`: cached hit returns exactly what a fresh `zoneMean` would produce at the same version.

**Source-verified.** `zoneKeyFor` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:117-125`) scopes keys by `cache.scope`, field, zone, layer and `v${version}`. After `markRollupDirty` clears `entries` (`:89-95`), the next `cachedZoneMean` call misses (`:152-155`) and recomputes from the current raster. Because entries carry their own `version` and the hit check requires `hit.version === cache.version` (`:148`), even a stray entry from an older generation cannot be returned. `notifyZoneCommits` (`:196-200`) applies the same invalidation to every live cache, so two sessions cannot share stale means.

**Runtime-probed.** After `nitrogenKgHa[0] += 1000`, a pre-bump read returned `100`; after `markRollupDirty(c,'probe-dirty')` the same read returned `110` (`changed: true`). The cache's own `hits`/`misses` advanced as expected.

**Agent impact.** The memo cannot mask a cell change **if the bump happens**; the remaining exposure is observability (F-16-01) and the two-hook bump placement (F-16-03), not the re-read logic itself.

**Fix.** None to the re-read path; add a test that reads, bumps via `notifyZoneCommits`, then reads again across two worlds.
