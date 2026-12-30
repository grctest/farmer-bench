# 05 — Neighbour exposure

Does downwind distance and direction drive a neighbour exposure and complaint risk signal?

## The mechanism

`driftComplaintRisk` (`src/farmbench/engine/community.ts:984`) is the single continuous risk authority. For each `neighbourIsDriftExposed` neighbour it multiplies:

- **sensitivity** (water body 1.0, beekeeper/sensitive crop 0.9, farm 0.7, town 0.5);
- **proximity** `1 / (1 + distanceKm²)`;
- **wind** `0.4 + 0.6 * min(1.5, windMs / 5)` (capped at 1.5 above 7.5 m/s);
- **alignment** `max(0, cos(bearing - downwindDeg))`, where `downwindDeg = windDirectionDeg + 180`;
- **buffer mitigation** `driftBufferMitigationFactor(bufferM, distanceKm * 1000)`, bounded at a 50 % reduction.

The farm total is capped at `0.9`. `neighbourIsDriftExposed` (`:895`) excludes `food_bank`/`coop`, enforces the 1.5 km `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` radius, and treats a farm as exposed only when its crop matches the sprayed crop.

## What works (`runtime-probed`, seed `wind-drift`)

- Day 1 (`dir 206`): total `driftComplaintRisk = 0.229` with no buffer. The seven shipped neighbours include a beekeeper 0.6 km west, an orchard 1.2 km east, a water body 0.4 km south and a town 2.5 km south.
- Day 17 (`dir 108`, `windMs 10.5`): risk `0.594` → `HOLD`.
- Day 29 (`dir 7`, `windMs 7`): risk `0.748` → `HOLD`; the creek 0.4 km south drives the value.
- `get_drift_risk` returns the risk, the per-crop neighbour filter (`cropNeighbours`), the `waterSetback` gate (400 m vs 30 m required, no violation), and the neighbour table with `distanceKm`/`bearing`.
- Risk falls when a planned `bufferM` is supplied — the engine test `get_drift_risk threads bufferM` (`tests/unit/engine/complaint-record-authority.test.ts:298`) passes. It is only reachable through the handler, not through the dispatcher (see §04).

## What is broken or missing

1. **Direction convention conflicts with the deposition/label paths (see §03).** `driftComplaintRisk` adds 180° to `windDirectionDeg`; `driftDepositionFactor`, the label checker and `crop-operations.ts` do not. On day 29 the same field readout reports `windTowardSensitive: true` and `depositionFactor: 0`. Whichever convention is intended, one of the two is currently chasing the wrong neighbour. **High.**
2. **`driftComplaintRisk` uses **regional** weather where settlement uses `fieldWeather`.** The tool and the `spray_field` gate call `dailyWeather(seed, day)`; the complaint filing path calls `sprayPassGeometry`, which calls `fieldWeather(...)`. For wind these currently coincide (field weather only perturbs temperature/precip), but in a non-neutral climate regime the observation uses `weatherForStateRead` (regime wind multiplier) while the gate does not — in a wet regime wind is 1.2× in the observation but 1.0× in `spray_field`/`get_drift_risk`. **Medium.**
3. **`nearestTargetDistanceM` is kilometres (see §01).**
4. **The risk is directory-wide, not per-field.** `driftComplaintRisk` does not consume the field `locationM`, only neighbour `distanceKm`/`bearing` and the field's crop id. Two fields on the same farm share one exposure number even though their seeded centroids (`fieldLocationFromId`) can be kilometres apart. **Medium.**
5. **No `border`/`bearing` validation for caller data**: neighbour bearing is a fixed cardinal map (`NEIGHBOUR_BEARING_DEG`), fine for shipped neighbours, but a non-cardinal bearing degrades to north silently. **Low.**

## Fixes

- Make `driftComplaintRisk` accept the field and use its published `locationM` (via `publishedFieldWeatherForField(field).locationM`) against each neighbour's computed `(xM, yM)` rather than only the catalogue `distanceKm`/`bearing`.
- Resolve `windMs`/`windDirectionDeg` from `weatherForStateRead` in `get_drift_risk`, `spray_field` and `sprayStop` (one seeded/regime-aware resolver), so gate = observation = settlement.
- Fix the direction convention once (see §03).
- Rescale `nearestTargetDistanceM` to metres and add a unit badge to the readout.

