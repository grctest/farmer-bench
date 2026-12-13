# Stage 4 - Weather and thermal (good and bad)

**Status: Partially functional (source-verified).** Seeded heat and humidity reach intake, thermal settlement, milk and welfare, and paid ventilation/water levers persist. Heat warnings exist through the generic forecast band and herd detail; there is no dairy-specific "cool now" alert naming a tool.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Heat intake from persisted weather | tick | `weather.ts#weatherForRunDay` -> `livestock-ration.ts#heatIntakeFactor` in `thermalReserveForHerd` and `herdDiscipline` | derived | heat notice | health/mortality | source-verified |
| Intake change flows into milk and welfare | Night | `effectiveYieldMultiplier` -> `productUnitsPerHead` -> `updateLivestock`; `herdWelfare` | `productUnits`, health | status | milk lbs | source-verified |
| Ventilation lever persists | `microclimate` | `heatIntakeFactor` `airflowHours`; `microclimateLivestock` persists 0-24 h (4,000 c) | `ventilationAirflowHours` | result | paid | source-verified |
| Cooling/water lever | `manage_water` / tick | `waterAvailable` -0.1; `waterAvailabilityForHerd`; heated troughs | reserves | reserve reports | sufficiency | source-verified |
| Heat/cold warning published | observation | `buildObservation` weather band and herd detail heat danger; cold stress notices | n/a | alerts | n/a | source-verified |
| THI conception/loss penalty | `breed`, Night | `livestock-breeding.ts#thiConceptionPenalty` in `gestationLossProbability`; `conceptionProbability` heat factor | n/a | breed result | conception/loss | source-verified |

## Trace

The same seeded day feeds thermal settlement and discipline. Humidity deepens appetite loss; airflow recovers part of it up to 16 h; crowding and a dry trough deepen it. For a lactating cow the loss lands on milk units through `yieldMultiplier`, and conception/loss probabilities read the same THI penalty on the breeding path.

## Findings

- **DC-13 (Low):** no dairy-specific heat alert names the next action (cool the tank, ventilate, water) before mortality. Fix: emit a `dairy:heat:<herd>` alert above `HEAT_BANDS.intakeOnsetC` naming `manage_livestock action:microclimate` and `action:water`. Positive: alert appears before a heat wave. Negative: no alert in moderate weather.
