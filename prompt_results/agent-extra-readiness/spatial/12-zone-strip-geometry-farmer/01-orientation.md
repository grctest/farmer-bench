# Stage 1 — Orientation

Under `--seed 1` the agent sees each field's acres indirectly (zone tools) and grid geometry via `get_grid_status`, but not strip row ranges or headland rows. `[SOURCE][RUNTIME]`

## What is exposed

- `get_grid_status` (`tools/registry/grid.ts:78-183`) returns `grid.cellM`, width/height cells, `chunkCells`; it computes strips at `:56` but exposes none of their ranges. `[SOURCE]`
- Zone acres are available through `src/farmbench/tools/registry/observability.ts#get_field_status(include_zones:true)` and `#get_zone_detail`, built by `src/farmbench/engine/zone-observability.ts:143-226`. `[SOURCE]`
- `bun run farmbench smoke --seed 1` [RUNTIME] → 4 phases; seeded field `F-001` has one zone `Z-01`.

## Verdict

PARTIAL (F2) — add `{startRow, rows, cols, coveredCells}` and `headlandRows` to the tool payload.
