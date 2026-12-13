# Stage 6 — LOD estimate

Question: reconcile the estimate layer count with the actual allocation, noting the documented deliberate divergence.

## What the source shows

- `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2` = 18 + 6 + 3 + 2 = **29** (`src/farmbench/engine/spatial/grid-tick.ts:153-154`).
- Actual per-field arrays: 18 layers + 2 tick weights + 6 running channels + `qDay` = **27** in `FieldGrid` (`src/farmbench/engine/spatial/layers.ts:84-95`), plus the entry-local `thermalUnweighted`/`thermalCount` = **2** in `GridFieldEntry` (`grid-tick.ts:169-180`). Total **29**.
- `gridMemoryBytes` counts exactly those 29 arrays (`layers.ts:359-370`).

So there is **no divergence in layer count**: the estimate matches the real inventory once the two entry-local thermal arrays are included. The parenthetical in `lat.md/spatial-internals.md#Level of detail` ("18 SoA layers + 6 accumulators + 3 weight/quality arrays") omits the `+2` thermal arrays, which is a documentation gap, not an engine mismatch.

The only true estimate-vs-allocation divergence is in **cell geometry** at 5/10 m when field dimensions are unknown: `cellsAt` falls back to `floor(base1mCells / m²)` while allocation uses `gridGeometryFor` ceil geometry (`src/farmbench/engine/spatial/parallel/lod.ts:57-62`). The live caller always supplies dimensions (`grid-tick.ts:459-463`), so it does not diverge in practice. The parity helper `lodEstimateParityNote` is reachable only from `resampleFieldGridToCellM`, which has no live caller (`layers.ts:284-352`).

## Verdict

**PASS (reconciled).** The layer count is exact; the doc parenthetical should add the two thermal arrays. Geometry divergence is confined to a dead helper.
