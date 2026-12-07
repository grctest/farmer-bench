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
