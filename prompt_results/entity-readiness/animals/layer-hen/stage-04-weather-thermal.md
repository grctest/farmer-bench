# Stage 4 - Weather and thermal conditions: good and bad

Verdict: **Partially functional.** Heat is a live, consequential input (intake, yield and
mortality), and the daily forecast is published to the agent. But layers are not given a
poultry-specific heat band, photoperiod is not seasonal, and the seasonal feed index is dead.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 4.1 | Daily temperature and humidity reach the herd tick | source-verified | `livestock-tick.ts:426-431` (`weatherForRunDay`), `1121-1167` thermal bands | Confirmed |
| 4.2 | Heat bands cost health and mortality | source-verified | `livestock-ration.ts:1133-1160`; `mitigateThermalLoad` `1076-1105`; applied `livestock-tick.ts:228-281` | Confirmed |
| 4.3 | Heat reduces intake and egg output for layers | source-verified | `heatIntakeFactor` `livestock-ration.ts:931-992`; used `livestock-tick.ts:870-873` and inside `herdDiscipline`; scales yield `livestock-tick.ts:913-922` | Confirmed |
| 4.4 | Heat raises mortality | source-verified | `thermalMortality` into `settleMortality` (`livestock-tick.ts:1570`); heat consequence mortality (`978-981`) | Confirmed |
| 4.5 | Poultry is more heat-sensitive than cattle in the bands | source-verified | `SPECIES_HEAT_RECOVERY_SHARE.layer = 0.35` (`livestock-ration.ts:994-1002`) is the only species term; `thermalBandsForDay` and `HEAT_BANDS` are species-blind | **Low finding LH-F12** |
| 4.6 | `buildObservation` publishes a heat window the agent can act on | source-verified (forecast) | `weatherOutlook`/`forecastOutlook` from `observe-alerts.ts` `publishedForecastBand`; no poultry-specific heat alert in `poultryAlerts` (`poultry.ts:905-1001`) | Partial |
| 4.5b | Sheltered/barn housing cuts the heat load | source-verified | `shelterThermalRelief` (`livestock-ration.ts:1184-1225`), `mitigateThermalLoad` | Confirmed |
| 4.7 | A photoperiod drop can push the flock into molt naturally | source-verified | `photoperiodHours` is a batch field only written by `manage_poultry action=light` (`poultry.ts:531-579`); molt only via paid `startForcedMolt` (`587-639`); no seasonal day-length term for poultry | **Medium finding LH-F9** |
| 4.8 | `layerProductionFactor` (photoperiod + molt) is real state | source-verified | `poultry.ts:641-720`; consumed at `livestock-tick-helpers.ts:369-372,566-575` | Confirmed |
| 4.9 | Seasonal `layerFeedIndex` is part of the live weather/cost cycle | source-verified | dead outside the fixture, see stage 3 row 3.10 | **Medium finding LH-F2** |
| 4.10 | Winter cold uplift and frozen water apply | source-verified | `livestock-tick.ts:1402-1413` (`MONOGASTRIC_COLD_UPLIFT`); `waterFreezeFraction` via `drinkableWaterShare` (`livestock-tick-helpers.ts:172-203`) | Confirmed |
| 4.11 | Heat-related value loss is realized and noticed | source-verified | `heatLossCents` `livestock-tick.ts:893-910`; `HERD_ATTRITION` notice `950-964` | Confirmed |

## Trace

- **Public tool/action and schema** - `get_weather`/`get_forecast` (environment read tools),
  `manage_work_windows`, and the herd actions `manage_livestock action:shelter` and
  `microclimate` (`brooderTempC`, `creepZoneWarmed`, `predatorProofed`, `airflowHours`).
- **Registration/availability predicate** - weather tools are in the environment domain
  (always active); `manage_livestock` requires a herd.
- **Handler** - `manageLivestock` shelter/microclimate branches persist `shelterKind`,
  `brooderTempC`, `ventilationAirflowHours`.
- **Engine mutation** - `thermalReserveForHerd` (`livestock-tick.ts:212-355`), `heatFactorForHerd`,
  `heatIntakeFactor`, `mitigateThermalLoad`, `layerProductionFactor`.
- **Scheduler/Night caller** - the daily livestock tick; cold-stress and shelter notices on Night.
- **Persisted state and invariants** - `HerdState.thermalFactor`, `waterQuality.frozenFraction`,
  `ventilationAirflowHours`, `shelterKind`; invariants via `assertLivestock`.
- **Observation/alert** - `weatherOutlook`, `forecastOutlook`, `COLD_STRESS_DANGER`,
  `THERMAL_SHELTERED`, `HERD_ATTRITION`, `WATER_AVAILABILITY_LOW`.
- **Ledger/NAV settlement** - heat losses reduce herd book value through mortality settlement;
  no separate heat ledger entry.
- **Exact source symbols** - `thermalBandsForDay`, `heatIntakeFactor`, `heatFactorForHerd`,
  `mitigateThermalLoad`, `shelterThermalRelief`, `layerProductionFactor`, `layerFeedIndex`,
  `SPECIES_HEAT_RECOVERY_SHARE`.
- **Evidence class** - source-verified. No runtime probe.
