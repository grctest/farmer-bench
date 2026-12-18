# Stage 7 — Live callers

**Question (prompt §3.7 / §4):** find live callers of `qDayRollup`, `zoneCropValues` and
`rollupZoneScalars`; are any reached from a tick or scoring path, or only from tests?
For every helper the docs name, find its live callers — a published function with no caller
is a defect.

**Docs consulted:** `lat.md/engine-support.md#Effects and commands` (the `@intentional-unwired`
standard for genuinely unwired surfaces), `#Zones and spatial readers`, `#Zone commits and
spatial health`; `lat.md/spatial-realism.md#Parallel determinism and caching` (cache hits are
memo-only); `lat.md/spatial-internals.md#Shards and reference close` (a documented
no-live-caller helper pattern).

## Live-caller ledger (source-verified)

| Helper | Live callers (chain) | Verdict |
|---|---|---|
| `spatial-nutrients-spray-health.ts#qDayRollup` (:1203) | `agronomy.ts:2261 → grid-tick.ts#applyGridTickToState:1570 → #closeNightChunks:1326 → qDayRollup:1482 → state.gridQuality:1733-1740`; consumers `gridQualityFactorFor:274-287`, `zone-nav.ts:50`, `tools/registry/grid.ts:118-119` | **LIVE** (night tick + scoring) |
| `realism/zone-nav.ts#zoneCropValues` (:17) | `scoring.ts#cropAssetValues:1469 → defaultPricers.cropValues:306 → computeNav → scoreFarmRun:1291`; authority-map `:71-78` | **LIVE** (scoring) |
| `field-zones.ts#rollupZoneScalars` (:254) | `describeFieldZones:555` ← `createFieldZones:493-501` (only `zoneCount` read) and `defineManagementZonesTool:2751-2760` (result dropped). `get_management_zones` uses `describeManagementZoneSeam` instead. | **DEAD RESULT** (computed, never consumed/exposed) |
| `spatial-nutrients-spray-health.ts#qDayForCell` (:1169) | only `tests/unit/engine/spatial-nutrients-spray-health.test.ts:34,435,518` and `p1-spatial-realism.test.ts:51,277-296` | **TEST-ONLY** (dead duplicate, divergent default) |
| `spatial/parallel/rollup-cache.ts#createRollupCache` (:44) | `grid-tick.ts#createGridWorld:350` and `applyGridTickToState` default; `globalRollupCache:202` | **LIVE** (memo container) |
| `rollup-cache.ts#markRollupDirty` (:79) | `grid-tick.ts:1854-1857` (raster change), `notifyZoneCommits:213` | **LIVE** (invalidation) |
| `rollup-cache.ts#notifyZoneCommits` (:210) | `scheduler/index.ts#runScheduler:1182` | **LIVE** (invalidation) |
| `rollup-cache.ts#cachedZoneMean` (:153) | `tools/registry/grid.ts#liveGridSummary:72` (moisture only); plus tests | **LIVE but telemetry-only** |
| `rollup-cache.ts#cachedFieldRollup` (:177) | only `tests/unit/parallel-rollup-cache.test.ts:97,108` | **TEST-ONLY** |
| `spatial/kernels.ts#closeDayCell` (`:290-321`) / `#DEFAULT_SENSITIVITIES` (`:324-331`) | `grid-tick.ts:1433-1437` | **LIVE** (the real cell close) |
| `spatial/kernels.ts#accumulateQualityTick`, `coverage.ts#workedFraction`, `io.ts#workedMean` | no live caller in the quality rollup (docs mark the reserved kernels opt-in and `workedMean` a roll-up helper) | **NOT ON THE NAV PATH** |

## Findings from the ledger

1. **The two rollups in this lens use different mechanisms.** The NAV/quality chain reads
   `qDayRollup` over *live* `qDay` bytes; the acreage-weighted `cachedFieldRollup` (the memo
   version) has no caller. So memoization does **not** change the weighting — but it also
   never participates in the guarantee the agent cares about. `createRollupCache` itself is
   pure memo: `markRollupDirty` only bumps a version and clears entries (`rollup-cache.ts:79-85`),
   and `cachedZoneMean` recomputes with the same `zoneMean` on a miss (`:167`). Verdict: cache
   is memo-only, consistent with `lat.md/spatial-realism.md#Parallel determinism and caching`.
2. **`qDayForCell` is a dead divergent duplicate.** Default `1/6` (`qDayForCell:1181`) vs
   `DEFAULT_SENSITIVITIES` (`kernels.ts:324-331`) used by the live `closeDayCell`. Fix by
   delegating to the live authority or deleting it from the docs.
3. **`rollupZoneScalars` has no consumer.** This is the acreage-weighted scalar helper the
   prompt names; its result is discarded by both live readers (see stage 4). Record as a
   dead published surface, not a passing result.
4. **`cachedZoneMean` is read only for moisture telemetry.** `get_grid_status` publishes
   `zoneMoistureMm` from the cache (`grid.ts:69-79`) and zone quality from `lastGridTickStats`
   (`grid.ts:96,118-119`), bypassing the cache. A reader explaining quality is not labelled
   as bypassing the rollup cache.
5. **Night writes do not bump the cache.** `applyGridTickToState` sets `rasterChanged` for
   work/rain/hail/zone-commit/kernel writes (`grid-tick.ts:1812-1831,1853-1857`) but the Night
   close rewrites `qDay` (`:1438`) without setting it; `cachedFieldRollup` has no caller, so
   this does not corrupt NAV, but any future quality cache reader would go stale.

## How to fix

- Give `rollupZoneScalars` a real consumer or remove it; expose its result via
  `defineManagementZonesTool`/`get_management_zones`.
- Make `qDayForCell` call `closeDayCell`/`DEFAULT_SENSITIVITIES`, or remove it.
- Either wire `cachedFieldRollup` into the quality reader (`get_grid_status`) and bump the
  cache after the Night close, or document the cache as moisture-only telemetry and stop
  describing it as the zone-mean memo for quality.
- Add a `bypassedRollupCache: true` marker on quality readers that read `lastGridTickStats`.

**Evidence:** source-verified ledger above; all findings cite file/symbol pairs and live-caller
chains; no runtime probe.
