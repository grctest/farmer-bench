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

## Enhancement pass

Re-verified every material claim against current source using `read`/`grep`/`glob` only (no bash, no runtime, no `bun test`, no lat CLI).

- Confirmed: RC-1 (`observability.ts:457`), RC-2 (`rollup-cache.ts:163`; tests `parallel-rollup-cache.test.ts:97`), RC-3 (`grid-tick.ts:1269-1272`), RC-4 (`rollup-cache.ts:196-200`; `scheduler/index.ts:1096`).
- Corrected: none.
- New: NEW-01 (`qDayRollup` at `spatial-nutrients-spray-health.ts:1209-1216` weights zero-cell zones at 1; empty zone lists come from `zoneStripsForField` at `grid-tick.ts:400-403` and `closeNightChunks` at `:989-995`).
- Fix assessment: RC-1 and RC-2 valid; RC-3 needs a concrete `rasterChanged` signal; RC-4 needs a global-cache fallback.
- Stale references: none found; `cachedFieldRollup` is still at `rollup-cache.ts:163`, `notifyZoneCommits` at `:196`, `markRollupDirty` at `:89`.
- Not re-probed: the fixed-seed 365-day season; no dispatcher probe was authorized.

Queries used: `cachedFieldRollup|cachedZoneMean` in `src` and `tests`; `notifyZoneCommits` in `src`; `gridQuality` in `engine/realism/zone-nav.ts`; `gridQualityFactorFor` in `engine`; `qDayRollup` in `engine`; `rollupCacheStats` in `src/farmbench`; `rollupCache` in `runner/dispatcher.ts` and `runner/session-commit.ts`.

Evidence-class summary: source-verified 5 (4 confirmed + 1 new); committed-artifact 1 (existing cache unit tests); runtime-probed 0; historical 0.
