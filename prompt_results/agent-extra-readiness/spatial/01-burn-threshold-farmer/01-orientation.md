# Stage 1 — Orientation (seed 1)

**Question:** does `get_field_status` / observation expose per-cell nutrient/spray state and cellM,
or only whole-field scalars?

**Verdict:** cell **geometry** is visible; per-cell values are not. Field/zone qDay is partially
visible through a different tool (`get_grid_status`), but neither the per-cell N/P/K/spray/damage
nor the burn receipt is on the agent tool surface.

## What works

- `lat.md/spatial-realism.md` states one realism ruleset (`SPATIAL_DEFAULTS`, `cellM: 1`) and
  `lat.md/spatial-internals.md#Level of detail` describes the LOD ladder.
- `src/farmbench/tools/registry/observability.ts#get_field_status` (order 1.5, phase `*`) returns
  whole-field soil scalars (`nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, moisture —
  lines 591-599) and, with `include_zones`, per-zone `zoneId`/`acres`/`cropId`/`yieldPotentialPct`
  (lines 549-557).
- `src/farmbench/tools/registry/observability.ts#get_zone_detail` (order, phase `*`) returns
  `grid: { cellM, widthCells, heightCells, totalCells }` (lines 1315-1322, 1358-1366), so the agent
  can learn cell size and shape.
- `src/farmbench/tools/registry/grid.ts#gridToolEntries` (`get_grid_status`, order 1.7, phase `*`)
  exposes `cellM`, zone strips, checksums and — under its `lod` block — `fieldQDay` and
  `qDayByZone` (lines 99-131). So field-level/zone-level closed quality is reachable.
- Default seed 1 fields carry zones + gridRef from `scenario.ts#createScenario` (lines 729-750),
  so the grid path is live without any opt-in.

## What is broken or missing

- **Per-cell nutrient/spray/qDay is fabricated, not measured.**
  `observability.ts#get_zone_detail` lines 1322-1329 builds
  `cells = Array.from({ length: totalCells }, (_, i) => ({ cellIdx: i, zoneId }))` from the whole
  field. The `cells` page therefore carries only an index and the requested zone; it is not a
  zone's real cell set and contains no N/P/K, sprayDeposit, damage01 or qDay. **Finding M1/F1.**
- **`buildObservation` does not carry spatial cell state.**
  `src/farmbench/engine/observe.ts#buildObservation` (line 4013) assembles field/herd/finance
  views; it contains no `cellM`, `burn`, `gridQuality`, `qDay` or per-cell projection. The agent's
  primary grounding tool cannot see the burn it is causing.
- **Burn receipt unreachable from tools.**
  `state.gridQuality.fields[fieldId].burn` (`grid-tick.ts#GridBurnReceipt`, lines 231-247) has no
  reader under `src/farmbench/tools/` (grep for `burnReceipt|.burn|burnedCells` there returns zero).
  The only human-facing burn/application view is the Elysia dashboard projection
  (`_elysia/app/src/sessions/observation.ts#applicationReceipts`, lines 4843-4884), not an agent tool.

## Fix

- Extend `get_zone_detail` to paginate the zone's real cells (from
  `spatial/grid-tick.ts#zoneStripsForField` / `spatial/coverage.ts#coverageMetadata`) and include
  paginated per-cell `nitrogenKgHa/phosphorusKgHa/potassiumKgHa`, `sprayDeposit`, `damage01`,
  `qDay`, plus a per-zone `burn` summary from `state.gridQuality`.
- Add an `enablingTool: 'get_zone_detail'` / `'get_grid_status'` hint to the field-work tool
  descriptions so the agent knows where to look before applying an over-rate pass.
