# Stage 4 - Weather and thermal (good and bad)

**Status: Partially functional (source-verified).** Seeded temperature, humidity, ventilation, density and water availability all reach intake and thermal settlement. Heat warnings reach observation. Cold drafts are modeled for young stock through brooder/creep only.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Heat intake uses persisted temp/humidity | tick | `weather.ts#weatherForRunDay` -> `livestock-ration.ts#heatIntakeFactor` in `livestock-tick.ts#thermalReserveForHerd` | derived | heat notice | health/mortality | source-verified |
| Ventilation lever | `microclimate` | `heatIntakeFactor` `airflowHours` (+0.12 at 16 h); `microclimateLivestock` persists 0-24 h | `ventilationAirflowHours` | result | paid | source-verified |
| Density deepens heat | tick | `heatFactorForHerd` `densityRatio = head/cap`, -up to 0.15 | derived | notice | intake | source-verified |
| Water outage deepens heat | tick | `waterAvailable:false` -0.1; `waterAvailabilityForHerd` | reserves | reserve alerts | sufficiency | source-verified |
| Heat event published before mortality | observation | `buildObservation` thermal/notice slices; `herdDetailView` heat danger | n/a | observation | n/a | source-verified |
| Cold drafts on young pigs | `microclimate`, tick | `assessCreepZone` (chilled piglets lose 25 %); `brooderTempC` only broiler/layer; `thermalReserveForHerd` cold wind chill | `creepZoneWarmed`, `brooderTempC` | notices | mortality | source-verified |
| Humidity compounding | tick | `HEAT_HUMIDITY_ONSET/ELEVATED/SEVERE` (55/70/80 %) | derived | notice | intake | source-verified |

## Trace

The same seeded day feeds two legs: thermal settlement (health/mortality) and
discipline (intake/gain/yield). Humidity deepens appetite loss; fans recover part of
it; crowding and a dry trough deepen it further. For swine the newborn micro-climate
is the farrowing creep zone, which is warmed by a paid action and otherwise loses
piglets.

## Findings

- **SW-L3 (Low):** the heat-window alert is generic (forecast band), with no swine
  ventilation/water action named in advance. Fix: emit a `swine:heat:<herd>` alert
  above `HEAT_BANDS.intakeOnsetC` naming `manage_livestock action:microclimate` and
  `action:water`. Positive: the alert appears before a heat wave. Negative: no alert
  in moderate weather.
