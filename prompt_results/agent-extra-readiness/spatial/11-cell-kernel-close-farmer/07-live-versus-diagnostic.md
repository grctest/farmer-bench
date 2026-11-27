# Stage 7 — Live versus diagnostic

## Question

Confirm settlement reads the live `q_day` raster, not a diagnostic recomputed from stale tick samples.

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) presents `closeDayCell` as the day-close contract; `lat.md/spatial-internals.md#Cell nutrient and spray health` (line 48) lists `qDayForCell` and `qDayRollup` as the cell-quality aggregators; `lat.md/engine-support.md#Zones and spatial readers` (line 53) describes zone/spatial health readers connecting realism data to reports. `lat.md/scoring.md#NAV and outcomes` (line 11) says `computeNav`/`scoreFarmRun` are the single source of truth for farm value. A reader of these docs would expect the closed raster to feed valuation.

## What works

- **The live chain is real**: `closeDayCell` → `closeNightChunks` → `entry.field.qDay` (`grid-tick.ts:625`) is reached from `applyGridTickToState` via `agronomy.ts:1273-1277` in a `--seed 1` dispatcher session. It is not a bench-only function.
- `qDayRollup` is genuinely live: `closeNightChunks` calls it at `grid-tick.ts:652` over the freshly written `qDay` cells and zone acres, producing `byZone`/`field` (`spatial-nutrients-spray-health.ts:1147-1171`).
- The parallel reference path exists and is consumed by parity tooling: `referenceNightClose` (`parallel/kernels.ts:60`) is called by `parallel/pool.ts:43`; `markRollupDirty` is live at `grid-tick.ts:529`.

## What is broken or missing for an AI agent

- **`qDayForCell` has no live production caller.** A symbol census across `src/**/*.ts` found only its definition (`spatial-nutrients-spray-health.ts:1113`); callers are confined to `tests/unit/engine/spatial-nutrients-spray-health.test.ts:398` and audit probes. It uses equal `1/6` defaults, giving `0.62652` where the live kernel gives `0.64713` (probe B). The documented "cell quality aggregator" is an orphan with different math.
- **`lastGridTickStats` has no production reader.** `lastStats` is module-local (`grid-tick.ts:163`), set at `825`, returned at `166-168`. All callers are tests and audit probes (`grid-tick-wiring.test.ts:334,549,580,658`; `realism-materialization.test.ts:51`). The closed per-zone means (`qDayByZone`), `fieldQDay` and `dirtyClosed` therefore never reach a tool, state or score. It is also shared across all sessions, so concurrent runs can overwrite each other's diagnostics.
- **Settlement reads the scalar stand path, not the raster.** `phenology.ts#tickCropStand:331-367` closes quality with `dailyQualityProduct` (`371`) and `seasonQualityIndex` over `stand.qualityAccumulator`; `crop-valuation.ts:47` and `crop-completion.ts:800` value/harvest from `stand.cumulativeQuality`. None of these imports `qDay` or `qDayByZone`. Probe E zeroed the entire `qDay` raster: `computeNav` stayed at 21,059,643, `computeDetailedNav` unchanged, stand `cumulativeQuality` unchanged at 0.74551.
- **`get_grid_status` does not surface the live close.** `liveGridSummary` (`observability.ts:411-448`) returns `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; scans across the season found 0 mentions of `qDay`/`lastNightClosed` in observations and 0 in the grid tool (probe F).
- **`benchNightClose` is another published orphan** (`io.ts:179-219`, no caller anywhere) with a different zero-GDD fallback (weight 1 instead of unweighted mean).

## Fix

1. Decide the contract explicitly: either (a) wire the closed raster into valuation/settlement — pass `fieldQDay`/`qDayByZone` into `dailyQualityProduct`/`seasonQualityIndex` for realism stands in `agronomy.ts`/`crop-zones.ts`, or (b) rename and document `q_day` as a diagnostic-only raster and remove the settlement implication from `lat.md/spatial-internals.md#Cell kernels`.
2. Replace module-local `lastStats` with a per-`GridWorld` stats field so concurrent sessions cannot bleed, and expose it through `get_grid_status`.
3. Delete or unify the orphan helpers `qDayForCell` and `benchNightClose` with `closeDayCell`, and update the doc links accordingly.

## Evidence citations

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113-1139`, `#qDayRollup:1147-1171`; `src/farmbench/engine/spatial/grid-tick.ts#lastStats:163`, `#lastGridTickStats:166-168`, `#closeNightChunks:625-652`, `#lastStats assignment:825`; `src/farmbench/engine/phenology.ts#tickCropStand:331-367`, `#dailyQualityProduct:371`; `src/farmbench/engine/crop-valuation.ts:47`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448`; `--seed 1` probe B `diagnosticVsLive`; probe E `settlementInvariance`; probe F `obsQDayMentions: 0`, `gridToolQDayMentions: 0`.
