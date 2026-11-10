# 05_missing — Gap audit: irrigation, drainage & water

Companion to `05_irrigation_drainage_water.md`. Same method and verdict scale
as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **No growth-stage peak pricing.** A uniform `waterQuality` multiplier applies;
  no stage-specific weight for corn tasseling, soy pod-fill, potato bulking,
  beet canopy or canola flowering was found. Right-day watering still wins via
  stress avoidance, but the peak-week skill from B5.1 is blunted.
- **Water-per-species granularity lives in file 07;** see
  `07_missing_livestock_feeding_water_housing.md` for trough/flow gaps.

## Missing

- **Winterisation consequences.** A `winterisationDue` helper exists
  (`engine/calibration.ts:155-165`) but no `winterise` tool and no burst-pipe /
  dead-pump / burst-line effect was found. Skipping autumn winterisation is
  free; doing it is pure roleplay.
- **Frost-tender planting and freeze protection.** No frost-risk gate or
  penalty on planting pumpkins/beans/early potatoes into forecast frost, and no
  frost-protection action. The frost-watch skill is untestable.
- **Runoff / setback / neighbour-water mechanics.** No manure/irrigation
  setback-to-stream/well/house distances (see also `03_missing`), no yard-
  runoff routing, no complaint-to-restriction chain for water. B5.5's
  compliance discipline has no engine behind it.
- **Uniformity / nozzle failures.** No pivot uniformity checks or clogged-
  nozzle events — the half-watered-circle month cannot occur, so walking the
  pivot has nothing to find.

## Implementation contract (verified gaps only)

Do not reimplement: tile installation exists; storm tile blowouts already auto-create `construct` + `repair_tile` work handled in `engine/crop-interventions.ts`; livestock water already supports fill/thaw/test/treat/repair through `manage_water`; forage weather already factors rain.

Build this next, in this order:

1. **Growth-stage irrigation weighting:** add stage-specific water-value weights (corn tasseling, soy pod-fill, potato bulking, beet canopy, canola flowering) to the irrigation completion path and surface them in scouting/field status. Test same-mm irrigation inside vs outside the crop's peak window.
2. **Winterisation as a work order:** add an `irrigation_winterise` action or irrigation-system upkeep item with a hard freeze deadline; skipping it creates a seeded burst-pipe/pump failure and repair cost. Wire it into the same Night tick that handles tile blowouts.
3. **Frost gating:** add a forecast-aware planting/harvest frost gate for pumpkins, dry beans and early potatoes; planting into forecast frost requires explicit override and risks a failed stand, while a frost-protection action has bounded cost and bounded benefit.
4. **Setbacks and runoff routing:** add field-to-stream/well/house distances and yard-runoff routing for irrigation/manure water; convert repeated violations into escalating restrictions through the existing compliance/neighbour-complaint path.
5. **Pivot uniformity failures:** add nozzle-clog/uniformity state to pivots, a walk-the-pivot inspection action, and a half-circle under-watering outcome that reduces quality unevenly by zone. Consume the existing field-weather and zone helpers instead of adding a parallel water model.
