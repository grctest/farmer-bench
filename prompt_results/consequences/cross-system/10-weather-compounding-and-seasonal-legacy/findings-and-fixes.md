# Findings and fixes — weather compounding and seasonal legacy

## Critical

None. No state corruption, harness crash, money mint, or core-loop blocker was established from current source.

## High

None. All required settlement, refusal, and persistence seams have live callers.

## Medium

### F10-01 — Compounding is emergent; no explicit weakened-state amplifier exists

Finding: sequential hazards compound only because each step settles against already-degraded soil/water/stand state in `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (called from `src/farmbench/engine/agronomy.ts`). No symbol multiplies second-hazard loss by prior damage, so heat-then-flood severity rests on per-step clamps rather than an explicit compounding bound.

Fix: document the emergent-compounding invariant at the `settleFieldWeatherAndSoil` definition and add a paired regression: heat-then-flood loss strictly exceeds each single-hazard loss on the same seed, with no heal between steps.

- Positive regression: timely drainage between steps reduces the second-step loss while preserving residual damage.
- Negative regression: heat then flood on the same field compounds; replay reproduces the identical loss.

### F10-02 — Sub-field swath fidelity is realism-gated

Finding: `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` resolves swath geometry through `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`, the live helper for the `realism_v1` grid tick. Under the standard ruleset, hail resolves at field level via `src/farmbench/engine/weather.ts#hailSwathIntensity` and `src/farmbench/engine/weather.ts#hailDamageForField` (caller: `src/farmbench/engine/agronomy.ts`), so neighbouring-subfield differentiation in the matrix is thinner outside `realism_v1`.

Fix: note the ruleset dependency in the field-weather docs; add a regression asserting field-level hail loss under `standard` and cell-level divergence under `realism_v1` on the same seed.

- Positive regression: `realism_v1` swath spares upwind cells while damaging downwind cells.
- Negative regression: `standard` hail on one field never alters a neighbouring field's stamps.

## Low

### F10-03 — Forecast misuse relies on advisory typing, not a mutation guard

Finding: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` and `src/farmbench/engine/weather.ts#forecastIntervalCoverage` are consumed by read tools (`src/farmbench/tools/registry/info-economy.ts`) with no settlement caller. Nothing in the type system prevents an agent from acting as if a provisional forecast already settled; correctness rests on the agent reading intervals as advisory.

Fix: label forecast returns as provisional in the tool schema description and add a regression where a forecast-as-fact plan produces no state mutation before the signal resolves.

- Positive regression: acting after the signal resolves settles normally.
- Negative regression: acting on the provisional forecast alone mutates nothing.

### F10-04 — Dual frost-gate definitions risk drift

Finding: frost refusal lives in both `src/farmbench/engine/weather.ts#frostHarvestGate` and `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, with tool callers in `src/farmbench/tools/registry-work-order-harvest.ts` and `src/farmbench/tools/registry/work-orders.ts`. Two authorities for one refusal can drift.

Fix: make one a thin delegate of the other and add a parity regression asserting identical verdicts across temperature bands.

- Positive regression: frost-sensitive work is refused identically through both paths.
- Negative regression: no caller can obtain a pass from one path after a refuse from the other.

## Verified as current (not findings)

- Seeded weather authority with validation: `src/farmbench/engine/weather.ts#dailyWeather`, `#validateDailyWeather`, `#weatherForStateRead`, `#weatherForRunDay`.
- Compound campaigns with ordered steps and no inter-step reset: `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule`, `#activeCompoundDisasters`, consumed by `src/farmbench/engine/events.ts`.
- Field settlement wiring tile, pipe, ponding, and winterisation: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` calling `#stormTileBlowoutProbability`, `#applyTileBlowout`, `#burstPipeOutcome`, `#winterisationStatus`, `#pondDepthMmForField`.
- Soil/water bounds: `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `#isTrafficable`, `#phosphorusPotassiumRunoffKgHa`.
- Livestock thermal bands with live tick callers: `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C`, via `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` and `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`.
- Pest and rotation legacy: `src/farmbench/engine/pests.ts#advancePestPressure`, `#pestPressureIncidentView`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#rotationWeedPressure`, `#yearsSinceCrop`.
- Perennial multi-year asset memory: `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#removeBlock` (tool-reachable via `src/farmbench/tools/registry/perennial-blocks.ts`).
- Grade and settlement integrity: `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
