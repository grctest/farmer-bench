# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see each zone's acres, grid dimensions and strip row ranges before it acts?

## What the source shows

- Field observation publishes per-zone `id`, `acres`, `standStage`, `gddAccrued`, `gddTarget`, `status` (`src/farmbench/engine/observe.ts:3718-3737`).
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:57-101`) publishes `grid` geometry (cellM, width/height cells, chunk cells), each zone's `strips` as `{ startRow, startCol, rows, cols, coveredCells }` and `headlandRows = grid.rows − Σ strip.rows`.
- The strips come from `zoneStripsForField(entry.field, field.acres, zones)` (`registry/grid.ts:67`; `src/farmbench/engine/spatial/grid-tick.ts:376`).
- The opening field has two full-width strips with `stripWidthM` (`src/farmbench/engine/scenario.ts:318-363`, `src/farmbench/engine/crop-zones.ts:230-267`), i.e. zones are *width* strips, but the published strip ranges are row bands.

## Verdict

**Partial.** Acres and row ranges are visible, but the row ranges describe a row-band partition that does not match the zone's actual width-strip geometry (see `02-proportional-mapping.md`). The agent sees numbers, not correct geometry.
