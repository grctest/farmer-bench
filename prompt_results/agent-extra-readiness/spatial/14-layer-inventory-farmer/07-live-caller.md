# 07 — Live caller

## Question

Find live callers of the layer inventory; are any layers declared but never advanced or read?

## Live-caller map

| Symbol | Live caller(s) | Evidence class |
|---|---|---|
| `layers.ts#LAYER_NAMES` | `allocFieldGrid`, `snapshotGrid`/`restoreGrid`, `gridLiveChecksum`, `refreshChecksum`, `shardParityNoticeForEntry`, dashboard `spatialView` | source-verified |
| `layers.ts#QUALITY_CHANNELS` | `allocFieldGrid`, `grid-tick` accumulators, `closeNightChunks`, `snapshotGrid`, `gridSnapshotChecksumV2` | source-verified |
| `grid-tick.ts#GRID_ESTIMATE_LAYERS` | `ensureFieldGrid`, `gridMemoryMBForEstimate`, dashboard `spatialView` | source-verified |
| `grid.ts#hashCells` | `snapshotGrid`, `restoreGrid`, `gridLiveChecksum`, `ensureFieldGrid`, `refreshChecksum` | source-verified |
| `io.ts#snapshotGrid` | `grid-tick.ts#snapshotFieldGrid` → `runner/session-commit.ts` (phase commit) | source-verified |
| `persistence/grid-snapshots.ts#persistGridSnapshots` | `persistence/snapshot-storage.ts:107` (phase commit) | source-verified |
| `grid-tick.ts#gridQualityFactorFor` | `crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306` | source-verified |
| `layers.ts#DEFAULT_ADVANCED_LAYERS` | dashboard `spatialView` only (`src/_elysia/app/src/sessions/observation.ts`) | source-verified |
| `layers.ts#LAYER_UNITS` | dashboard `spatialView` only | source-verified |
| `layers.ts#layerExtent` | dashboard `spatialView` only | source-verified |
| `layers.ts#QUALITY_LAYER` | dashboard `spatialView` only | source-verified |
| `layers.ts#readCell` | **no live caller** | source-verified |
| `layers.ts#resampleFieldGridToCellM` | **no live caller** (documented) | source-verified |
| `layers.ts#resampleLayer` | only `resampleFieldGridToCellM` | source-verified |

## Findings

1. **No engine or agent-tool caller for `DEFAULT_ADVANCED_LAYERS` / `LAYER_UNITS` / `layerExtent` / `QUALITY_LAYER`.** These are the inventory labels; the dashboard uses them, but the agent-facing `get_grid_status` does not. The agent therefore cannot tell which layers are supposed to be advanceable.
2. **Unpublished dead helpers.** `readCell` has no caller anywhere; `resampleFieldGridToCellM` and `resampleLayer` have no live caller. These are public API surface with no effect on a run.
3. **All 18 declared layers are hashed and persisted**, even the layers that are not advanced. That is correct for the inventory contract, but "declared" is not the same as "live" for `emergence01`, `weedSeedbank01`, and the six `q*` rasters on the default path.

## What works

- The core inventory is wired end-to-end: allocation → tick accumulators → Night close → `gridQualityFactorFor` settlement → snapshot → persistence → replay restore.
- No declared layer is missing from allocation, hashing or snapshots.

## How to fix

- Import and emit `DEFAULT_ADVANCED_LAYERS`, `LAYER_UNITS`, `QUALITY_LAYER` in `src/farmbench/tools/registry/grid.ts` so the agent gets the same layer-status labels as the dashboard.
- Wire `readCell` into a bounded cell sample in `get_grid_status` (with a small cap) or annotate it `@intentional-unwired` and remove it from the public surface.
- Mark `resampleFieldGridToCellM` as `@intentional-unwired` (consistent with the existing docs) or connect it to the actual LOD decision path.
