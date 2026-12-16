# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see the declared layer and quality-channel inventory before it acts?

## What works

- **source-verified** `LAYER_NAMES` (18 entries, `layers.ts:35-54`) and `QUALITY_CHANNELS`
  (water, nutrient, thermal, pest, physical, management; `:22-29`) are exported and re-exported through the public API, and `QUALITY_LAYER` maps each channel to its raster.
- **source-verified** the grid status tool reports per-field `cellM`, checksum and live checksum, zone moisture means and LOD/cache stats (`tools/registry/grid.ts:60-115`).

## Gaps

- No tool publishes the layer inventory or any layer value other than moisture. An agent cannot see nitrogen, spray deposit, damage or the q-channel values, let alone the channel list.
- The observation has no grid layer block at all.

## Fix

- Add a `gridLayers` block to `get_grid_status`: `declared: LAYER_NAMES`, `channels: QUALITY_CHANNELS`, and a paginated per-zone mean per layer from `zoneMean`/`cachedZoneMean`.
