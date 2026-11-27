# 7. Live callers — cached entry points vs direct readers and orphan helpers

A published helper with no live caller is a finding, not a pass. This stage enumerates the caller chains for every rollup-cache symbol the docs name.

## Caller map (verified by `grep` over `src/` and `scripts/`)

| Symbol | Live production callers | Verdict |
|---|---|---|
| `createRollupCache` | `grid-tick.ts:186` (`createGridWorld` default); `rollup-cache.ts:161` (`globalRollupCache`) | wired |
| `markRollupDirty` | `grid-tick.ts:529` (via `applyGridTickToState`); `rollup-cache.ts:170` (via `notifyZoneCommits`) | wired, but two different caches |
| `cachedZoneMean` | `observability.ts:433` (via `liveGridSummary` ← `get_grid_status`); `rollup-cache.ts:147` (via `cachedFieldRollup`) | wired in tests + `get_grid_status`, **not** `get_field_status` |
| `cachedFieldRollup` | tests only (`parallel-rollup-cache.test.ts:91,102`) | **no production caller** |
| `rollupCacheStats` | `dispatcher.ts:551` (`sessionOperatorTelemetry`), tests, bench harness type | wired but reads global cache |
| `rollupCacheVersion` | tests only | no production caller (diagnostic API) |
| `notifyZoneCommits` | `scheduler/index.ts:484` | wired, bumps global only |
| `globalRollupCache` | `grid-tick.ts:530` fallback, `dispatcher.ts:551` telemetry | wired but disjoint from world memo |
| `qDayRollup` | `grid-tick.ts:652` (`closeNightChunks`), tests, probe scripts | wired but output discarded into `lastStats` |
| `qDayForCell` | kernels/tests; `closeDayCell` computes the live quality | wired in Night close (when it runs) |
| `zoneMean` (direct) | `rollup-cache.ts:126` only (inside the memo) | no bypass readers |
| `fieldRollup` (direct) | `rollup-cache.ts:149` only | no bypass readers |
| `lastGridTickStats` | tests only | **no production consumer** |
| `fieldRollupCropId` | `crop-zones.ts:976` (`isHeterogeneousField`), unit test | orphan w.r.t. crop gate |

## What works

- No production reader bypasses `cachedZoneMean` to call `zoneMean`/`fieldRollup` directly, so the memo is the single spatial layer reader in `src/`.
- `applyGridTickToState` is a single live insertion point from `agronomy.ts#createAgronomySystem.run:1277`, matching `lat.md/simulation.md#Tick ordering` and `lat.md/spatial-internals.md#Cell kernels`.
- `markRollupDirty`/`cachedZoneMean` are correctly version-scoped; the unit suite confirms exact equality with recompute.

## What is broken or missing

- **`cachedFieldRollup` is the acres-weighted field rollup named by the docs, but has no production caller.** The only acres-weighted field rollup that runs is `qDayRollup` inside `closeNightChunks`, which bypasses the cache entirely. So "field quality rolls up through cached zone means" is not true on any live path.
- **The only consumer of `qDayRollup`'s result is `lastGridTickStats`, read by tests.** A published result consumed only by diagnostics cannot change a decision.
- **`get_field_status` is not among the cached readers**, despite being named as the cache-warming tool in the audit prompt and the docs' observability framing.
- **Telemetry's `rollupCacheStats(globalRollupCache)` is the wrong object** relative to `context.rollupCache = session.gridWorld.rollupCache` at `dispatcher.ts:1317`.

## Probe evidence

`/tmp/opencode/probe-spatial-16/cache-coherence-probe.ts` final counters:

```
CACHE_WORLD {version:12, bumps:12, lastBumpReason:"grid-tick:F-001"}
CACHE_GLOBAL {version:0, bumps:0}
TELEMETRY_ROLLUP {version:0, bumps:0}
```

`grep -rn "lastGridTickStats" src scripts tests` returns only `grid-tick.ts` definitions plus two unit-test files. `grep -rn "qDay|fieldQDay" src/farmbench/engine/scoring.ts src/farmbench/engine/realism/zone-nav.ts src/farmbench/engine/observe.ts` returns no matches.

## How to fix

1. Route the live field rollup through `cachedFieldRollup` (or retire it and document that `qDayRollup` is the canonical rollup) so a single documented entry point exists.
2. Wire `qDayRollup` output into state and scoring (stages 5–6) and remove the diagnostics-only seam.
3. Use `fieldRollupCropId` in `isCroppedField`, and either export `rollupCacheVersion`/`cachedFieldRollup` as live tool-facing APIs or delete them.

See findings F2, F4, F5, and F8 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/engine-support.md#Zones and spatial readers`, `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/runner-internals.md#Turn transcripts`, `src/farmbench/tools/registry-types.ts` (`rollupCache` context field), `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts`, `src/farmbench/engine/crop-zones.ts#fieldRollupCropId`.
