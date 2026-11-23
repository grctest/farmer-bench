# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see each zone's acres, the grid dimensions, and the strip row ranges before it acts?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` (lines 7–11) says a field can split into up to six zones with their own soil, crop, and yield potential, and that zone acreage/shape constraints decide weighting. `lat.md/spatial-realism.md#Grid truth` (lines 13–17) defines the grid and says `applyGridTickToState` advances the world gated by `gridTickEnabled`. `lat.md/spatial-internals.md#Cell addressing and hashing` (lines 13–17) promises a canonical per-cell address. `lat.md/tool-catalog.md#Observation and memory` (line 11) names `observabilityToolEntries` as the telemetry surface; `lat.md/tools.md#Observations` (lines 19–24) says observations expose farm truth without leaking internals.

## What works

- The seed-1 opening is real and inspectable: `bun run farmbench smoke --seed 1` exits 0 with four phase advances. `sp12-dispatcher.ts` shows F-001 = 40 acres, `widthM 200`, `lengthM 809`, `gridRef {cellM:1, widthCells:200, heightCells:809, chunkCells:64}`, one zone `Z-01` at 40 acres.
- `get_grid_status` (`src/farmbench/tools/registry/observability.ts#getGridStatus:450`) is phase `*`, so it is callable before `end_phase`; `invokeTool` returned `ok: true` for the 70/30 case and its `data.grids[0].grid` repeats `cellM/widthCells/heightCells/chunkCells`.
- `get_field_status` reports `zoneCount` and an ad-hoc `headlandAcres` (`observability.ts:253-262`); with 28 + 8 acre zones on a 40-acre field it reported `headlandAcres: 4`.
- `get_zone_detail` (`observability.ts:285`) exists as a separate zone reader (our probe called it without a `zoneId` and got `VALIDATION_ERROR`, i.e. it is schema-gated, not absent).

## What is broken or missing for an AI agent

- **No strip row ranges anywhere in the observation.** `sp12-dispatcher.ts` recorded `liveGridKeys: ['cellM','checksum','moistureMm','zoneMoistureMm']` and `observationMentionsStrips: false`. The agent sees zone *moisture means* but not which rows belong to which zone.
- **No covered-cell counts and no headland rows.** `liveGridSummary` (`observability.ts:411-448`) returns four keys; it never calls `headlandAcres` and never reports `ZoneStrip.startRow/rows`. The `headlandAcres` value in `get_field_status` is not cross-checked against grid coverage, so a field can advertise 4 headland acres while every grid row is assigned to a zone.
- **The agent cannot create uneven zones through tools.** No registered tool writes `field.zones`; the realism opening supplies a single full-field zone. `farmbench smoke --help` exposes only `--seed`, so the persona instruction to configure uneven acreage under smoke is not executable on the public surface. Geometry probes therefore had to install zones on synthetic seed-1 state.

## Fix

1. Extend `liveGridSummary` (`src/farmbench/tools/registry/observability.ts:411-448`) to emit `zones: [{id, acres, strips:[{startRow,startCol,rows,cols}], coveredCells, expectedCells}]` and `headland: {startRow, rows, cells, acres}`, reusing `zoneStripsForField` and `headlandAcres`.
2. Add the same compact `gridGeometry` view to `src/farmbench/engine/observe.ts#buildObservation` so a text-only agent sees row ranges without an extra tool call.
3. Provide a read/write zone-configuration tool (or a documented scenario hook) so an agent can actually create 70/30 zones; until then, label zone acreage as scenario-fixed in `lat.md/spatial-realism.md#Field zones`.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#getGridStatus:450`, `#liveGridSummary:411-448`, `#getFieldStatus:114` (headland at 253–262), `#getZoneDetail:285`; `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:245`; probes `sp12-dispatcher.out`, `sp12-fieldstatus.out`, `bun run farmbench smoke --seed 1`.
