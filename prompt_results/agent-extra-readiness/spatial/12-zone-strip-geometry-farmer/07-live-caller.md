# 07 — Live caller: strip geometry reaches Night close and settlement

## Intent

The brief requires every documented helper to have a live caller and an
observable effect, not merely test coverage. In this lens:
`zoneStripsForField` → `closeNightChunks` → Night close → `state.gridQuality` →
scoring/harvest.

## Live caller chain

1. **Tick entry:** `src/farmbench/engine/agronomy.ts#createAgronomySystem`
   calls `applyGridTickToState(withInventory, seed, context.completedClock,
   ...)` at the tail of the agronomy slot (agronomy.ts:2467).
2. **Night close:** in `applyGridTickToState`
   (`src/farmbench/engine/spatial/grid-tick.ts`), when
   `clock.phase === 'night'` and `isCroppedField(field)` (1720), it calls
   `closeNightChunks` (1722) with `field.acres` and `field.zones`.
   `closeNightChunks` (1333) builds the per-zone cell lists through
   `zoneStripsForField` (1364), closes dirty cells with `closeDayCell`, then
   calls `qDayRollup({ cellsByZone, zoneAcres })` (1489).
3. **State write:** the resulting `qDayByZone` / `fieldQDay` are assigned to
   `qualityFields[field.id]` and merged into `state.gridQuality` at the end of
   the tick (grid-tick.ts:1730–1744, 1881).
4. **Settlement consumers:**
   - `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` (280)
     resolves `state.gridQuality.fields[fieldId].qDayByZone[zoneId]`.
   - `src/farmbench/engine/crop-completion-harvest.ts:735` and
     `src/farmbench/engine/crop-completion.ts:1434` apply
     `gridQualityFactorFor(state, field.id, order.zoneId)` to zoned harvest
     settlement.
   - `scoring.ts#cropAssetValues` → `zoneCropValues`
     (`engine/realism/zone-nav.ts`) consumes `qDayByZone` for growing-crop NAV;
     `observe-views.ts:4306` reads the field-level factor for display.
5. **Same geometry on other paths:**
   - `applyZoneCommitDeltas` (grid-tick.ts:517) uses `zoneStripsForField`
     (527) to apply nutrient/pH/OM/spray deltas to strip cells; it is fed by
     `queueZoneCommitDelta` from `crop-zone-commit.ts` (2042, 2051).
   - `zoneSoilRowsForField` (701, called from 1006) uses the strip rows to
     mirror per-zone pH/organic matter into the raster.
   - The public `get_grid_status` tool (`tools/registry/grid.ts:52`) uses the
     same builder for its `strips` payload.
   - The dashboard observation reader (`src/_elysia/app/src/sessions/observation.ts:8062`)
     uses it for the field desk overlay.

No documented helper in this chain is dead except `headlandAcres` (see
findings F-03). `closeNightChunks` is intentionally module-private and has a
live caller.

## Probe evidence

`probes/probe-04-live-caller-and-evidence.seed1.ts` / `.out` (seed 1,
28/12 ac winter wheat, two `advance_one_day` calls):

- `state.gridQuality.fields['F-001']` exists with
  `qDayByZone: { Z-01: 0.974833, Z-02: 0.974833 }` and
  `fieldQDay: 0.9748328328132629`.
- `gridQualityFactorFor(state, 'F-001', 'Z-01')` returns `0.974833`
  (matches `qDayByZone`).
- Replacing `qDayByZone` with `1/1` changes `growingCrops` from `86` to `89`
  and net NAV from `22,052,728` to `22,052,731` cents.
- `get_grid_status` returns the live strips `566 / 243` rows with
  `coveredCells 113,200 / 48,600`, matching the tick geometry.

## What works

- The strip builder is used by the tick, not just exposed by a read-only tool.
- Night close writes the zone and field quality into canonical state.
- Harvest settlement and scoring consume that state; zone quality moves NAV.
- Deltas from zone commits write to strip cells only, so headland rows are not
  modified by zone operations.

## What is broken or missing

- **F-02 (Medium) — the documented `standard` gate is stale.** `lat.md/spatial-realism.md`
  says `gridTickEnabled` "returns false for `standard` and otherwise requires a
  field carrying both a grid ref and zones", but the implementation
  (grid-tick.ts:612–616) has no ruleset check, and `buildStartingState` now
  always attaches zones + `gridRef` (scenario.ts:725–744). As a result every
  opening field — including `buildStartingState(catalog)` — ticks the grid path
  and the strip builder, and two cases in
  `tests/unit/engine/grid-tick-wiring.test.ts` fail:
  "standard state returns by reference, allocates nothing, warns nothing"
  (`gridTickEnabled` expected `false`, received `true`) and "standard 4-tick
  run is deterministic and notice-free" (30.1 s vs 5 s timeout, plus
  `gridEntryFor` is defined).
- `src/farmbench/engine/observe.ts#buildObservation` does not expose strip
  geometry or `headlandRows`; the agent must call `get_grid_status` separately
  (probe 4: `mentionsStrips: false`). That is acceptable if the tool is the
  documented surface, but the observation gap makes geometry easy to miss in a
  text-only turn.
- Two other `grid-tick-wiring.test.ts` failures are fixture staleness rather
  than strip defects: the §B 1-zone uniform test has `activeCropForField`
  return `null` because its day-1 corn stand is killed (stage `failed`) before
  Night close, so `nutrientQByZone` is `{}`; the planted-zone GDD test has both
  day-1 corn/soybean zone stands fail before `qualityAccumulator` is set.
  These should be fixed by planting an in-season crop or a frost-tolerant
  stand.

## Fix

- Update `lat.md/spatial-realism.md` and the `grid-tick-wiring.test.ts`
  "standard" cases to the current single-realism contract (or reintroduce a
  ruleset gate if `standard` is still meant to be grid-free); update the 5 s
  test budget once the full real grid is expected to allocate.
- Add `strips`/`headlandRows` to `buildObservation` (or a compact summary) so
  the orientation surface is consistent with `get_grid_status`.
- Fix the two stale day-1 planting fixtures to plant a frost-safe crop (e.g.
  winter wheat) or set a non-killing day.
- Add an end-to-end assertion that `state.gridQuality.qDayByZone` is consumed
  by `computeNav` for a zoned field (the probe already demonstrates the delta).
