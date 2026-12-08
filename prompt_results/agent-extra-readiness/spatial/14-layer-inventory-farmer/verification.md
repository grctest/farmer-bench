# Verification

## What verified

- `LAYER_NAMES` has 18 entries and `QUALITY_CHANNELS` has 6; `allocFieldGrid` allocates a `Float32Array` for every `LAYER_NAMES` entry, plus `tickWeight`, `tickWeightThermal`, six `runningDayQ` channels and `qDay`.
- `accumulateQualityTick` is called for every dirty cell and updates all six running-day channels; `closeDayCell` closes `qDay` and zeroes all channel accumulators at Night.
- `hashCells` is called with `LAYER_NAMES.map(...)` in alloc, `refreshChecksum` and `snapshotGrid`, so every raster layer is hashed.
- `snapshotGrid` serialises every layer, both weight arrays, all `runningDayQ` channels, `qDay`, dirty bits and soil bounds; `restoreGrid` validates lengths and both checksums before accepting.
- `GRID_ESTIMATE_LAYERS = 18 + 6 + 3 = 27` matches the actual allocated array count exactly (18 layers + 2 weights + 6 accumulators + qDay); the "divergence" is only in how bench docs count logical layers, not in the number.

## What did not verify

- No runtime, no `bun test tests/unit/engine/grid-tick-wiring.test.ts`, no `bun scripts/bench/tick-bench.ts`. Runtime not re-probed.
- Whether an agent can practically inspect a non-moisture layer - no, because of LI-1.

## rg queries used (scoped to src/farmbench)

- `qDayRollup`
- `gridQuality|zoneMean|rollup|qDay|cache` in `tools/registry`
- `cachedZoneMean|cachedFieldRollup|markRollupDirty|createGridWorld|notifyZoneCommits` in `tests`

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Full allocation | `layers.ts:101-133` | source-verified |
| All channels closed | `grid-tick.ts:969-984` | source-verified |
| Full-layer hashing | `grid-tick.ts:464-467`, `:497-500` | source-verified |
| Full persistence | `io.ts:83-122`, `:125-182` | source-verified |
| Estimate parity | `grid-tick.ts:151-152` | source-verified |
| Observability gap | `tools/registry/grid.ts:97-130` | source-verified |

## Fixed setup

seed 42, `realism_v1`, standard diversified farm, 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified every material claim against current source using `read`/`grep`/`glob` only (no bash, no runtime, no `bun test`, no lat CLI).

- Confirmed: LI-1 (`tools/registry/grid.ts:97-130`), LI-3 (`grid-tick.ts:497-500`, `:261-264`; `io.ts:66-79`), LI-4 (`grid.ts:134-138`, `observability.ts:457`).
- Corrected: LI-2 scope - `ph` is not written by the reserved seam (`reserved-kernels.ts:141-173`); the seam writes only `emergence01`/`gddAccum`/`sprayDeposit`/`weedSeedbank01`/`damage01` and the six `q*` rasters (`grid-tick.ts:862-876`).
- New: NEW-01 (`grid-tick.ts:738-765` discards `nutrientCellTick` uptake; no N/P/K layer writes anywhere), NEW-02 (`compaction01` read at `grid-tick.ts:716` but never written; `ph` never read; `organicMatterPct` read at `:756` but never written).
- Stale references: `accumulateQualityTick`/`closeDayCell` now live in `engine/spatial/kernels.ts:240`/`:271` (the report's `grid-tick.ts:798`/`:969-984` are call sites); `refreshChecksum` (496), `updateDirtyChunks` (573) and `closeNightChunks` (885) are module-private.
- Not re-probed: the fixed-seed 365-day season; no dispatcher probe was authorized.

Queries used: `layers\.[A-Za-z0-9_]+\s*\[[^\]]*\]\s*=`, `\.layers\[`, `nitrogenKgHa|phosphorusKgHa|potassiumKgHa` in `engine/spatial`, `compaction01|emergence01|gddAccum|weedSeedbank01` in `engine/spatial`, `readCell\(`, `reservedRasterKernelsEnabled`, `refreshChecksum|closeNightChunks|updateDirtyChunks`.

Evidence-class summary: source-verified 6 (3 confirmed + 1 corrected + 2 new); committed-artifact 0; runtime-probed 0; historical 0.
