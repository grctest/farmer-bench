# Gate 03 — Progressive and bounded

Repeated exposure and compound steps worsen under clamps with integer settlement and no instant reset; compounding is emergent from ordered per-step settlement on degraded state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated seeded draws keyed by seed/day; regime shifts are deterministic | `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#climateRegimeForYear` |
| Registration/availability predicate | Catalog-driven climate regimes bound the draw sequence | `src/farmbench/catalog/climate.ts` (via `loadClimateCatalog`), `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence` |
| Handler | Compound steps iterate in order with no reset between steps | `src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters` |
| Engine mutation | Soil flux, trafficability, runoff, and tile blowout apply bounded per-tick deltas | `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability` |
| Scheduler/Night caller | Successive hazards land on already-degraded soil/water/stand state | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Persisted state | Water-filled pore space, compaction, ponding, and repair records accumulate | `src/farmbench/engine/soil.ts#isTrafficable`, `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` |
| Observation/alert | Pest pressure accrues with weather-driven inoculum under its own clamps | `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/pests.ts#pestPressureIncidentView` |
| Recovery action | Thermal load degrades intake and freezes water progressively by band | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` |
| Buyer/disposal gate | Rotation pathogen/weed pressure and frost loss scale grade, bounded below full value | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct` |
| Ledger/NAV settlement | Integer-cent settlement; invariants hold across replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**

Evidence class: source-verified (mechanism) / MISSING — no explicit weakened-state compound amplifier symbol; compounding is emergent, not separately bounded.
