# Stage 4 — Headland exclusion

**Question (prompt §3.4).** When zone acres total less than field acres, are the leftover rows
excluded from every strip and never double-counted?

## What works (source-verified)

- In `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField`, `usableRows` is floored to
  `grid.rows * weightTotal / fieldAcres` (`:650–656`), so when the zones cover less than the field,
  `usableRows < grid.rows`. Strips only span rows `[0, usableRows)` (`:676–687`); the tail rows
  are in no strip and are never pushed into a zone cell list by `closeNightChunks`
  (`:1364–1376`). Headland is therefore excluded from grid-truth rollups and cannot be
  double-counted there. `lat.md/spatial-internals.md#Grid IO` (:79) and
  `lat.md/spatial-realism.md#Field zones` (:13) document exactly this tail-row headland.
- The agent can see the exclusion after a tick: `src/farmbench/tools/registry/grid.ts#liveGridSummary`
  publishes `strips.headlandRows = grid.rows - coveredRows` (`:127–130`) where `coveredRows` is
  the sum of strip rows (`:93–95`). This resolves the prior audit's "headland not published" gap.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` weights the field mean by
  configured `zoneAcres` (`:1213–1225`), which sums to `weightTotal`, not `fieldAcres`; headland
  acres are therefore excluded from the field quality mean.

## What is broken / missing for the agent

- **Coverage headland is in a different place.** `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices`
  (:985–1009) leaves headland as *trailing columns* (`c1` capped at `grid.cols` and accumulated
  from `zone.acres / orderAcres`), and `rasterizeOrderCoverage` (:1018–1044) marks only those
  column slices as worked. So the same zone's grid-truth headland is the bottom rows while its
  work-coverage headland is the right-hand columns. F1 (High) captures this; it is the central
  failure of the "one canonical strip" guarantee.
- `headlandRows` is a row *count*, not cell indices or acres, so the agent cannot reconstruct
  exactly which cells were excluded from a strip from the tool readout alone.

## How to fix

Unify the layout (see F1), then expose per-zone `headlandCells`/`headlandAcres` in
`liveGridSummary` rather than only a global `headlandRows` count.

**Docs:** `lat.md/spatial-internals.md#Coverage masks` (:53–61),
`lat.md/scheduler.md#Coverage and zones` (:27–33).
**Runtime:** not re-probed.
