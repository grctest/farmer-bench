# Stage 4 — Headland exclusion

## Question

When zone acres total less than field acres, are the leftover rows excluded from every strip and never double-counted?

## Intended contract (docs)

The `zoneStripsForField` docblock (`src/farmbench/engine/spatial/grid-tick.ts:238-244) explicitly promises: "leftover rows when zone acres < field acres are headland (unworked, excluded from every strip)." `lat.md/spatial-realism.md#Field zones` and `lat.md/spatial-internals.md#Coverage masks` tie unworked area to coverage truth; `src/farmbench/engine/field-zones.ts#headlandAcres:49-57` computes exactly that remainder and is valid state (`assertFieldZones:158-162` only rejects zone acres *exceeding* field acres).

## What works

- The headland quantity is computable and visible in aggregate: `headlandAcres(40, [{28},{8}]) = 4`, and `get_field_status` reports `headlandAcres: 4` for the same configuration (`sp12-fieldstatus.ts`). `assertFieldZones` deliberately permits zone totals below field acres, so headland is a first-class, legal state.

## What is broken or missing for an AI agent

- **Headland is never excluded from the raster.** `zoneStripsForField` never calls `headlandAcres` and has no headland output at all. In `sp12-strips.ts` on a 100×100 grid:
  - `70/20` on 100 acres → `headlandAcres: 10`, yet `covered: 10000`, `uncoveredRowsApprox: 0` — the last zone silently works all 10 headland rows.
  - single 70-acre zone on 100 acres → `headlandAcres: 30`, yet the zone receives all 10,000 cells.
- The two agent-facing readers disagree: `get_field_status` says 4 headland acres while `get_grid_status` exposes no headland rows and `zoneMoistureMm` is computed over strips that include them. An agent planning around headland exclusion has no way to detect the contradiction.
- `src/farmbench/engine/field-zones.ts#headlandAcres` has **no live production caller** (grep: only its definition and unit tests). The one helper that encodes the documented guarantee is dead code relative to the strip builder.

## Fix

1. In `zoneStripsForField`, compute `headland = headlandAcres(fieldAcres, zones)` and convert it to a row count (`Math.floor(headland / fieldAcres * rows)`); cap the sum of zone strips at `rows - headlandRows` and emit the leftover band as an explicit headland strip that no zone consumes.
2. Have `liveGridSummary` and `get_field_status` both read the same `headlandAcres` helper and the same strip result so the two views cannot diverge; add `headland.cells` to `get_grid_status`.
3. Add a seed-1 test asserting that a 70/20 field yields exactly 70/20/10 row bands with 7000/2000/0 zone cells and 1000 headland cells.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:238-278`, `src/farmbench/engine/field-zones.ts#headlandAcres:49-57` + `#assertFieldZones:158-162`; `src/farmbench/tools/registry/observability.ts#getFieldStatus:114,253-262`; probes `sp12-strips.out`, `sp12-fieldstatus.out`; `lat.md/spatial-internals.md#Coverage masks`.
