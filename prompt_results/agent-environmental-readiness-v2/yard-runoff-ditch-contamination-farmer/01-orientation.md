# Stage 1 - Orientation

Does the yard readout expose containment state, ditch proximity and the last rain event?

**Verdict: NO.** There is no yard entity or containment state to read, and no yard-runoff
readout.

## What exists

- Field drainage risk: `get_drainage_risk`
  (`src/farmbench/tools/registry/observability.ts`, order around line 2454) returns water
  filled pore space, pond depth, tile condition/blowout, outlet state, waterway condition
  and waterway sediment loss for a field. `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts`, line 914) is a similar read.
- Weather: the day's rain is available through the forecast/weather tools
  (`lat.md/weather.md#Daily weather`).
- Water setback: `waterSetbackGate` (`src/farmbench/engine/community.ts`, lines 739-776)
  compares a field's `distanceToWaterM` with `WATER_SETBACK_MIN_DISTANCE_M = 30` against
  `neighbour-creek`. That is a spray-setback gate, not yard runoff.

## What is missing

- **Containment state.** `DrainageContainmentInput`
  (`src/farmbench/engine/automation.ts`, lines 276-280) is a function parameter type, not
  persisted state. No `FarmState` field records whether a yard is contained, and no tool
  sets or repairs containment.
- **Ditch proximity for a yard.** There is no yard location; `distanceToWaterM` is a
  per-field setback, and `waterwayFraction` is a field drainage property.
- **A yard runoff readout.** `yardRunoffRouting`'s `contaminationRisk` is never published;
  only a `YARD_RUNOFF_TO_DITCH` notice exists, and it can never fire (stage 2).
- **The last rain event** as a yard-specific readout (the weather is available, but not
  joined to a yard).

## Consequence

The agent has nothing to inspect and nothing to act on. This is YRD-02.

## References

- Design intent: `lat.md/land-water.md#Drainage`,
  `lat.md/environmental-systems.md#Manure management`.
- Source: `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting`,
  `src/farmbench/engine/automation.ts#DrainageContainmentInput`.
