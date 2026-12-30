# Stage 1 — Orientation

Question: under `--seed 1`, does `get_field_status` or observation expose per-cell nutrient/spray state and `cellM`, or only whole-field scalars?

## What the agent actually sees (probe 1)

Seed-1 field `F-001` is 40 acres with `gridRef` `{cellM: 1, widthCells: 200, heightCells: 809, chunkCells: 64}` and two zones `Z-01`/`Z-02` at 20 acres each (`probes/probe-01-orientation.seed1.out`).

| Surface | Whole-field scalars | Zones | `cellM` | Per-cell nutrient | Per-cell spray | `qDay` / burn |
|---|---|---|---|---|---|---|
| `get_field_status` | yes (`soil.{nitrogenKgHa,phosphorusKgHa,potassiumKgHa,ph,organicMatterPct}`) | rows `{zoneId, acres, cropId, stage, yieldPotentialPct}` only | no | no | no (`sprayApplications` count only) | no |
| `get_zone_detail` | no zone soil | yes, with `grid: {cellM, widthCells, heightCells, totalCells}` | yes | no — `cells` are `{cellIdx, zoneId}` only | no | no |
| `get_grid_status` | `liveGrid.moistureMm`, `zoneMoistureMm` | strip geometry | yes (`liveGrid.cellM`) | no | no | `lod.fieldQDay` = 1, `qDayByZone` = {} on M/A/E ticks |
| `get_observation` (`buildObservation`) | yes | zone rows (`observe.ts:6163`) | no | no | no | no (grep of the whole observation: `qDay` 0, `cellM` 0, `burn` 0) |

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`) returns the whole-field soil block only. Its zone rows (`:562-573`) carry `zoneId, acres, cropId, stage, yieldPotentialPct`, no soil, no spike.
- `get_zone_detail` (`observability.ts:1268`) returns `grid.cellM` and a paged list of `{cellIdx, zoneId}` rows — the cells carry no nutrient/spray/qDay values.
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:139`) builds `liveGrid` from `gridEntryFor(...)`: `cellM`, moisture, LOD and strips. It reports `lod.fieldQDay` from `lastGridTickStats()` (`grid.ts:97`); on any M/A/E tick `grid-tick.ts:1861` pushes the placeholder `fieldQDay: 1, qDayByZone: {}`. Probe 4 confirms the tool returns `fieldQDay: 1`, `qDayByZone: {}` while `state.gridQuality` holds `0.938 / {Z-01: 0.907, Z-02: 0.969}`.
- No tool exposes the burn receipt (`state.gridQuality.fields[fieldId].burn`) or the threshold table (see `02-threshold-table.md`).

## What this means for the agent

The farmer persona is told to "watch for burn and spray-damage flags". Under seed 1 it cannot: the only way to learn that a zone burned is an indirect change in the numbers in the settlement explain block (see `07-damage-settlement.md`), or `get_fertilizer_applications` (a rate/efficacy audit, no burn field). The whole-field `soil.nitrogenKgHa` in `get_field_status` is the *mean* soil pool, so it is the exact number that hides a zone-local burn (probe 3: mean 375.2 returns burn 1, covered cell 655.4 returns 0.773).

## Verdict for this stage

**Leaked to the agent through the wrong shape.** Per-cell state exists in engine rasters and per-zone state exists in `zoneSoils`/`gridQuality`, but the agent's tool surface only exposes whole-field soil scalars plus `cellM` via `get_zone_detail`. Neither `qDay` nor the burn receipt reaches a tool.

Fix: see finding **F5** in `findings-and-fixes.md`.
