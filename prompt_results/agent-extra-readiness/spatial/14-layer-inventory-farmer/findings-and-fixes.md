# Findings and fixes — layer inventory

Verdict **READY-WITH-GAPS**: allocation, hashing and persistence cover the full inventory, but
advancement and observability do not.

## F1 [Medium] Eight rasters never advance in a default run

- **Where:** `emergence01`, `weedSeedbank01`, `qWater`..`qManagement` are written only by `advanceReservedKernels` (`src/farmbench/engine/spatial/reserved-kernels.ts`) behind `reservedRasterKernelsEnabled` (`src/farmbench/engine/run-config.ts:299-301`; `grid-tick.ts:1511`); no CLI/tool sets `enableReservedRasterKernels` (`run-config.ts:30,244-246`).
- **Why:** the layers are declared, allocated, hashed and persisted but are dead in normal play, so the inventory overstates what grid truth tracks.
- **Fix:** enable reserved kernels by default or remove the dormant layers; publish `advancing` per layer.
- **Evidence:** source-verified.

## F2 [Medium] Grid layer values are not agent-observable

- **Where:** `tools/registry/grid.ts:60-115` reports only zone moisture means and checksums.
- **Why:** a missing or stuck layer cannot be seen in a seeded run, which the prompt requires.
- **Fix:** add a paged per-layer/per-zone mean block.
- **Evidence:** source-verified.

## F3 [Low] Grid-truth doc understates the live layer set

- **Where:** `lat.md/spatial-realism.md#Grid truth` says only N/P/K, moisture and compaction are read/written.
- **Why:** pH/OM are mirrored, GDD/spray/damage are written; the q* are the dormant ones.
- **Fix:** correct the doc.
- **Evidence:** source-verified (`grid-tick.ts:970-1070`).

## F4 [Low] Stored checksum lags mid-day changes

- **Where:** `refreshChecksum` only at allocation and Night close with closed > 0 (`grid-tick.ts:752-759,1600-1602`).
- **Why:** `entry.checksum` is a last-close archive value while `gridLiveChecksum` is current.
- **Fix:** document the distinction in the grid tool payload.
- **Evidence:** source-verified.

## F5 [Low] Snapshot format is version-1 with no layer extension point

- **Where:** `spatial/io.ts#restoreGrid` rejects non-version-1 and requires every `LAYER_NAMES` entry (:119-165).
- **Why:** adding a layer breaks old records.
- **Fix:** store the layer map and default missing layers on restore.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `allocFieldGrid` creates a typed array for every `LAYER_NAMES` entry plus weights, six accumulators and qDay (`layers.ts:161-215`).
- **source-verified** `hashCells` covers all 18 layers at allocation and Night refresh (`grid-tick.ts:714-720,752-759`).
- **source-verified** snapshots persist and restore every layer, weight, accumulator, qDay and dirty bit with a v2 checksum (`io.ts:90-180`).
- **source-verified** `GRID_ESTIMATE_LAYERS` is estimate-only and matches the field-side allocation (`grid-tick.ts:123-124,688,1841`).
