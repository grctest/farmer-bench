# Verification

## What verified

- `markRollupDirty` increments `version`/`bumps`, records the reason, and clears only the entries of the cache passed to it (`rollup-cache.ts:89-95`).
- `applyGridTickToState` calls `markRollupDirty` on `options.world?.rollupCache ?? globalRollupCache` at tick end (`grid-tick.ts:1269-1272`), before the next tool read.
- `createRollupCache` starts at version 0 with empty entries and a unique scope (`rollup-cache.ts:54-67`); each world gets its own via `createGridWorld`.
- `cachedZoneMean` keys on scope/field/zone/layer/version and recomputes on miss (`rollup-cache.ts:133-156`); it is called from `tools/registry/grid.ts:71`.
- `qDayRollup` is live in the Night close (`grid-tick.ts:996`, definition `spatial-nutrients-spray-health.ts:1198`) and acres-weights zone means.
- NAV reads `state.gridQuality` directly (`engine/realism/zone-nav.ts:38,54`) and harvest paths use `gridQualityFactorFor` (`crop-completion.ts:1415`, `crop-completion-harvest.ts:426`), so a stale memo cannot reach NAV.
- Session telemetry exposes `rollupCacheStats` (`session-commit.ts:56`, surfaced `dispatcher.ts:620`).

## What did not verify

- No runtime: no `--seed 1` season, no `bun test tests/unit/parallel-rollup-cache.test.ts`, no `bun scripts/bench/parallel-bench.ts`. Runtime not re-probed.
- Whether `get_field_status` could indirectly show quality - no; it has no such fields (RC-1).

## rg queries used (scoped to src/farmbench)

- `cachedZoneMean|cachedFieldRollup|notifyZoneCommits|markRollupDirty|globalRollupCache|createRollupCache`
- `qDayRollup`
- `gridQualityFactorFor|gridQuality`
- `zoneMean`
- `rollupCache` in `runner/dispatcher.ts`, `tools/registry-types.ts`

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Invalidation clears and bumps | `rollup-cache.ts:89-95` | source-verified |
| Tick bumps owning cache | `grid-tick.ts:1269` | source-verified |
| Quality rollup live | `grid-tick.ts:996` | source-verified |
| NAV bypasses cache | `zone-nav.ts:38,54` | source-verified |
| Field tool lacks cache/quality | `observability.ts:457` | source-verified |
| Cache unit tests | `tests/unit/parallel-rollup-cache.test.ts:56-116` | committed-artifact |

## Fixed setup

seed 42, `realism_v1`, standard diversified farm, 365 days. Runtime not re-probed.
