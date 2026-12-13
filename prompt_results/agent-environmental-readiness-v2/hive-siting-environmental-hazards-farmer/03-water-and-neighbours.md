# Stage 3 - Water and neighbours

Question: does proximity to water points or sensitive neighbours change site risk, and does the nearest neighbour have a real effect?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- A water-point hazard exists as a scored site kind: `src/farmbench/engine/apiary-quality.ts:768-779` (`SITING_WATER_HAZARD`), and geography treats it as zero water distance: `src/farmbench/engine/apiary-quality.ts:626-627` (`seam.waterCheckPassed === true || seam.siteKind === 'water_point' ? 0 : 1`).
- Sensitive-neighbour lookup is real and state-derived: `src/farmbench/engine/community.ts:945-963` (`nearestSensitiveNeighbour`) filters by drift distance and kind (beekeeper, water body, sensitive crop, town), sorted by distance then id.
- The nearest distance feeds both the tick's hazard magnitude (`src/farmbench/engine/bees.ts:1196-1202`) and the quote tool (`src/farmbench/tools/registry/quotes.ts:1177-1183`).
- The water setback gate is a real state-derived check: `src/farmbench/engine/community.ts:740-772` (`WATER_SETBACK_MIN_DISTANCE_M` = 30, reads `field.distanceToWaterM` or the water-body neighbour). It is exposed by `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1912`).

## What is broken or missing

1. **Water siting is a label, not a check.** `siteKind` and `waterCheckPassed` come from the agent's own call (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:33-93`, seam built at 82-92). No water feature, paddock trough (`PaddockState.waterId`, `src/farmbench/engine/housing.ts:129`), `field.distanceToWaterM` or `waterSetbackGate` result is consulted when siting hives. There is no stock-route entity in state at all (`stock_route` appears only in `foundation-seams.ts:120` and `apiary-quality.ts:659,756`). HS-04.
2. **`stand_upkeep` asserts the water check.** `manageApiaryUpkeep` writes `waterCheckPassed: true` into the seam whenever a stand is maintained (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:398`), with no check against water state. That also silently creates a seam (and therefore activates siting) for a colony that was only placed with `site`.
3. **Neighbour proximity changes the hazard but not standing.** Standing moves only through spray-drift fallout (`recordNeighbourComplaint` from `src/farmbench/engine/bees.ts:1930-1945`) or explicit complaint tools; placing hives next to a sensitive neighbour costs nothing socially. HS-12.
4. **No sensitive neighbour means maximum hazard in the tick** (`neighbourProximity(undefined) === 1`, `src/farmbench/engine/apiary-quality.ts:804-812`) while the tool assumes 5 km (`src/farmbench/tools/registry/quotes.ts:1181`). HS-07.
5. **The water setback gate is not wired to the apiary.** `waterSetbackGate` has exactly one caller, `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1912`); it never gates hive placement even though it reports `enablingTool: 'spray_field'` on a violation (`src/farmbench/engine/community.ts:768-771`).

## Fixes

- In `manageBeesPlace`/`manageBeesReposition` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`), derive the water hazard from state instead of accepting `waterCheckPassed`: call `waterSetbackGate(state, briefing.seam?.fieldId)` and reject or downgrade a claimed water point inside `WATER_SETBACK_MIN_DISTANCE_M`; check `paddocks[].waterId` for trough proximity.
- Replace the hard-coded `waterCheckPassed: true` at `registry-apiary-upkeep.ts:398` with the gate's boolean (and its `distanceM` in the result data).
- Add a neighbour-standing/complaint path for hive placement within the drift-adjacent radius, mirroring `recordNeighbourComplaint`.
- Either document that no stock route exists in the state model or add one (a paddock lane or field flag) that `siteKind` can be validated against.
