# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see coverage masks, zone acreage and setback geometry before it requests a half-field pass?

## What works

- Zone acreage: `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`) lists per-zone `zoneId`, `acres`, crop, yield potential and progress; `get_zone_detail` adds stand stage, pest/disease, prescriptions and the grid summary.
- Coverage geometry: `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries`) exposes zone strips (`startRow`, `startCol`, `rows`, `cols`, `coveredCells`), headland rows, `cellM` and per-zone moisture; persisted rows add dirty chunk ids.
- Work-order coverage: `get_work_orders` returns `coverage.doneRuns`, `doneAcres`, `zoneProgress` and optional `dirtyChunks` on the order record (`src/farmbench/engine/scheduler/work-orders.ts#WorkOrderCoverage`).
- Setback geometry is partly derivable from state: `sprayLegalContextWithBuffer` (`src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`) derives harvest day, REI hours, plant-back days and `distanceToSensitiveM` from the nearest sensitive neighbour or the field water distance.

## What is missing

- The agent cannot see the worked **mask** itself; only run-length bands / dirty chunk ids.
- No tool publishes setback distance, buffer width or the blocked/unblocked result per zone before booking. The values are derived inside the spray planning helper, not exposed as a readout.
- Per-cell nutrient/spray state is not visible (see the burn-threshold audit for the same gap).

## Assessment

Orientation is partial: acreage and grid strips are visible, the mask is not, and buffer geometry is internal. An agent can reason about a half-field pass from zone acres, but cannot verify setback placement in advance.

Runtime behavior: **not re-probed**.
