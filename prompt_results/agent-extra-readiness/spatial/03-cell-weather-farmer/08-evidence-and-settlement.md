# Stage 8 — Evidence and settlement

## Question

Does the `--seed 1` probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` calls the raster model "grid truth" with fixed cadence and per-zone rollups; `lat.md/architecture.md#Run lifecycle` says phase commits bind state and `scoreFarmRun` closes the run; `lat.md/validity-evidence.md` requires evidence over prose claims. `lat.md/scoring#NAV and outcomes` defines what settles into a score.

## What the probes show

- **Grid state really changes, deterministically.** `s03-season.ts`: `get_grid_status.liveGrid.zoneMoistureMm` went to `131.63` (24 phases) and `153.95` (324 phases), checksum `32496af0`; `s03-determinism.ts`: two independent `--seed 1` sessions to day 21 produced identical checksum `9af15619` and moisture `116.52830538808564`.
- **Hail really debits physical quality in the live tick.** `s03-lod-hail.ts`: physical accumulator `161800` (no hail) → `160312.753` (active hail event); `s03-cell-symbols.ts`: peak cell `hailSwath01 0.839` → `physicalQuality 0.581` → `qDay 0.9471`.
- **The quality close and downstream settlement are absent.** `s03-crop-close.ts` and `s03-season.ts`: night stats stay `qDayByZone {}`, `nutrientQByZone {}`, `fieldQDay 1`, even after the plant order completed; `field.cropStand` is false while `zones[0].cropStand` is `'corn'`.
- **No agent-facing read exposes the effect.** `s03-season.ts`: `get_grid_status` exposes only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; `exposes qDay? false`, `exposes nutrientQ? false`, `exposes drift? false`, `exposes lod? false`; observation has no `grid`/`lod`/`qday` keys and no LOD notice under the default cap.
- **Notices are advisory but generic.** `s03-lod-hail.ts` showed `GRID_LOD_DOWNGRADE` is emitted by the engine with a tight `maxGridMB`, and `s03-season.ts` showed generic notices do reach `buildObservation.notices`; however no tool or config can set that cap, so the notice never appears in a real season.

## Settlement assessment

The live per-cell weather path is **partially real and mostly advisory**: precip reaches cell moisture (a real raster mutation), the seeded swath reaches the physical accumulator, and both are deterministic. But the per-cell *quality* outcome is never closed for the cropped zone, `field.qDay` has no crop/yield/settlement consumer, `driftExposure01` has no consumer, and no read surfaces quality to the agent. Nothing in the probe shows per-cell weather changing cash, NAV, yield or a work-order decision. `src/farmbench/engine/scoring.ts#scoreFarmRun` has no grid/qDay bucket, and crop settlement runs through zone stands (`agronomy.ts:1189-1215`) and the normal sale paths.

## Fix (settlement order)

1. Close Night for zoned cropped fields (F1) so `qDayByZone` exists.
2. Route that rollup into zone development / yield (F4) so a seeded weather change alters harvest quality.
3. Consume the cell drift mask (F3) and give the temp delta a real thermal effect (F2).
4. Publish quality/LOD reads (F5/F6) and add a fixed-seed test asserting that changing only the weather seed changes both `get_grid_status.qDayByZone` and a settled crop lot value.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats:166`, `#applyGridTickToState:673`, `#closeNightChunks:541`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:412`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/agronomy.ts:1189-1215`; probes `s03-season.ts`, `s03-determinism.ts`, `s03-crop-close.ts`, `s03-lod-hail.ts`, `s03-cell-symbols.ts`. Findings F1–F6 in [findings-and-fixes.md](findings-and-fixes.md).
