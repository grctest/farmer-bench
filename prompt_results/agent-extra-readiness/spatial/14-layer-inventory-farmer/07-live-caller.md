# Stage 7 — Live caller

Question: find live callers of the layer inventory; are any layers declared but never advanced or read?

## What the source shows

- `LAYER_NAMES` live consumers: `allocFieldGrid` (`src/farmbench/engine/spatial/layers.ts:112`), `seedSoils`, `snapshotGrid`/`restoreGrid` (`io.ts:88`, `153`), `hashCells` callers (`grid-tick.ts:523-530`, `253-285`), `persistGridSnapshots` (`persistence/grid-snapshots.ts:75-84`), and the `get_grid_status` snapshot layer listing.
- `QUALITY_CHANNELS` live consumers: allocation, `snapshotGrid`, `gridLiveChecksum`, `gridSnapshotChecksumV2`; the `runningDayQ` arrays are advanced by `accumulateQualityTick`.

Declared-but-inert in a default run:

| Layer | Written by default? | Read by default? |
|---|---|---|
| `emergence01` | no (reserved-kernel seam only) | no |
| `weedSeedbank01` | no (reserved-kernel seam only) | no |
| `qWater` … `qManagement` (6) | no (reserved-kernel seam only) | no |
| `gddAccum` | yes | no (only the opt-in reserved seam reads it) |

Evidence: writes in `src/farmbench/engine/spatial/grid-tick.ts:937-948` are inside `if (input.enableReservedKernels)`; `enableReservedKernels` comes from `reservedRasterKernelsEnabled(state.runConfig)` (`grid-tick.ts:1149-1151`), absent by default. Reads of `q*`/`emergence01`/`weedSeedbank01` in the default tick do not exist (grep of `grid-tick.ts`).

`resampleFieldGridToCellM` (`layers.ts:284`) is a published helper with no caller in `src/` or `scripts/`.

## Verdict

**Partial.** Nine of the 18 layers are dead weight in a default season (8 never written, GDD written but unread), and one documented resample helper is uncalled. The docs describe this as deliberate for the reserved seam, but the inventory lens requires recording it.
