# Gate 1 — Triggerable and reachable

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified; committed-artifact for event annual rates.
- **Question:** does a seeded daily draw, event, campaign step or Night pass reach each required weather exposure, and is every hazard reachable through a live caller (not prose)?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Clock `end_phase`, `advance_one_day`, `end_day`; event tools `get_events`, `get_extreme_outlook`, `get_disaster_campaign`, `arm_disaster_campaign`, `respond_to_incident`; field/weather reads `get_weather_forecast`, `get_work_windows`, `get_drainage_risk`, `get_soil_report`, `get_crop_guide`, `scout_field`; `manage_water_ops` (`arm_frost_protection`, `service_pivot`, `set_drainage_outlet`, `check_stock_water`); `manage_work_windows` (`enable`, `read`); `winterise_irrigation`; `repair_tile`; `repair_burst_pipe`; `harvest_crop`; `plant_field`/`start_work_order`. |
| Registration / availability predicate | Registry is phase-gated (`availableToolsForState`): clock tools in interactive phases; `arm_disaster_campaign` in `M/A/E`; Night-only systems run inside `tick.ts#runTick` after the evening close. `manage_work_windows` is an optional seam; absent seam = neutral reads. |
| Handler | `tools/registry/events.ts#eventsToolEntries`; `tools/registry/work-windows.ts#workWindowToolEntries`; `tools/registry/water-operations.ts#waterOpsToolEntries`; `tools/registry/infrastructure.ts#infrastructureToolEntries`; `tools/registry-work-orders.ts` harvest/plant gates. |
| Engine mutation | `weather.ts#dailyWeather` (`seed`, `day`, climate); `weather.ts#weatherForStateRead`/`#weatherForRunDay`; `events.ts#createEventSystem`; `events.ts#startDisasterCampaign`/`#armDisasterCampaign`; `weather-compound-disasters.ts#activeCompoundDisasters`; `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `tile-drainage.ts#applyTileBlowout`; `water-rights.ts#burstPipeOutcome`; `agronomy.ts` tick fields. |
| Scheduler / Night caller | `tick.ts#runTick` fixed system order; `agronomy.ts#createAgronomySystem` (phase-gated); `events.ts#createEventSystem` (night campaign step and event draws); `work-windows.ts#advanceWorkWindowNight` (night caching of next day); `automation.ts#runNightAutomations`. |
| Persisted state | `state.events[]`, `state.climate`, `state.runConfig.activeDisasterCampaign`, per-field `soil`, `drainage` (`tileBlowout`, `tileBlowoutDetail`, `lastBlowoutYearIndex`), `winterisedYearIndex`, `burstUntilDay`, `burstCostPosted`, `cropStand`, `weedSeedbank`, `deepCompaction`, `perennialBlock`, `state.inventory[]`, `state.ledger`, `state.notices[]`. |
| Observation / alert | `observe.ts#buildObservation`; `observe-alerts.ts#environmentalReadinessAlerts`, `#deepCompactionCarryoverAlerts`, `#workWindowAlerts`, `#namedDeadlines`, `#noticeEnablingTool`. |
| Recovery action | `repair_tile`, `repair_burst_pipe`, `winterise_irrigation`, `manage_water_ops` frost protection/stock water, `respond_to_incident`, drainage outlet, replant, `configure_root_store`. |
| Buyer / disposal gate | `crop-completion-harvest.ts` settlement and `crop-quality.ts#harvestGradeForCrop`/`rootFrostExposureLossPct`; `market-sale-paths.ts` gates; `scoring.ts#computeNav`. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry`; `agronomy-charges.ts#settleAgronomyCharges`; `scoring.ts#computeNav`, `#forcedLiquidationNav`. |
| Exact source symbols | `weather.ts#dailyWeather` (460), `#validateDailyWeather` (624), `#weatherForRunDay` (2109), `#weatherForStateRead` (2199), `#fieldWeather` (961), `#weatherForField` (1057), `#frostPocketOffsetForProfile` (885), `#climateRegimeForYear` (1091), `#advanceClimateState` (1328), `#createClimateSystem` (1388), `#hailSwathIntensity` (1651), `#hailDamageForField` (1703), `#frostHarvestGate` (1546), `#driftDepositionFactor` (1725), `#forecastWeatherWithConfidence` (757), `#forecastIntervalCoverage` (1898); `spatial/weather-field.ts#hailSwathForDay`, `#cellWeatherInputs`; `events.ts#createEventSystem`, `#compoundEventFactor` (1444), `#activeHazardCount`; `weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule` (205), `#activeCompoundDisasters` (238). |
| Evidence class | **source-verified** (live callers traced); event annual rates are **committed-artifact**. |

## Hazard coverage (trigger → live caller)

| Hazard / authority | Seed / trigger reachable | Live caller chain | Verdict |
|---|---|---|---|
| Daily weather | `dailyWeather(seed, day, …)` keys every draw by seed and day (`weather.ts:460`, `weather` RNG stream); `validateDailyWeather` runs before returning. | `createAgronomySystem` calls `weatherForRunDay`/`weatherForStateRead` each tick; `weatherForStateRead` appends storm gust and regime multipliers once. | **Reachable** |
| Compound campaigns | `COMPOUND_DISASTER_CAMPAIGNS` has 5 campaigns; `armDisasterCampaign` (250,000c retainer) or opening `runConfig.activeDisasterCampaign` sets it. | `events.ts` campaign block inside `createEventSystem` (night, `clock.day === step.startDay`) pushes a scripted `EventState` with `campaignId`/`rawSeverity`; `activeHazardCount` + `compoundEventFactor` set `compoundFactor`. | **Reachable, defective** (F-01, F-02) |
| Field weather | `settleFieldWeatherAndSoil` runs each agronomy tick. | `agronomy.ts` loop calls `settleFieldWeatherAndSoil`; feeds `fieldWeatherProfileForField`, `weatherForField`, `frostPocketOffsetForProfile`, `updateSoilWithFlux`, `tileDrainageForSoilWater`, `pondDepthMmForField`. | **Reachable** |
| Hail / frost / wind | Hail event active → `hailSwathIntensity` + `hailDamageForField` in `agronomy.ts`; frost floors from `frostPocketOffsetForProfile`; wind lodging from `lodgingPercentFromWeather`. | `agronomy.ts` crop fold; `water-operations.ts#frostHarvestGateForField` on perennial harvest; `tools/harvest-gates.ts` and `registry-work-orders.ts` frost gate; `tools/registry/perennial-blocks.ts` calls `frostHarvestGateForField`. | **Reachable**; parity assertion inert (F-04) |
| Soil and water | `updateSoilWithFlux` sole writer of tile drainage to soil water; tile blowout rolled on `weather` stream; `stormTileBlowoutProbability` → `applyTileBlowout`. | `settleFieldWeatherAndSoil` night branch; `tile-drainage.ts`; `soil.ts#phosphorusPotassiumRunoffKgHa`, `#isTrafficable`. | **Reachable** |
| Winter water | `winterisationStatus` + `burstPipeOutcome` on Night when `hasIrrigationSystem` is true. | `settleFieldWeatherAndSoil` night branch pushes `burstRepairs`; `agronomy.ts` stamps `burstUntilDay` and posts the once-keyed emergency repair; `repair_burst_pipe` clears. | **Reachable** |
| Livestock heat/cold | `stressIsDangerous(index, 'heat'|'cold')` against `HEAT_DANGER_THI=80` / `COLD_DANGER_WINDCHILL_C=-12`; `heatFactorForHerd` → `heatIntakeFactor`; `waterFreezeFraction`. | `livestock-tick.ts` (242, 261, 319, 874), `livestock-husbandry.ts` (220, 503); observations in `observe-views.ts`. | **Reachable** |
| Pest / perennial legacy | `advancePestPressure` + `pestWeatherGrowthFactor`; `rotationPathogenPressure`/`rotationWeedPressure` from field/zone history; `perennialBlockFactor`. | `agronomy.ts`, `crop-quality.ts`, `perennial-blocks.ts`, `observe-alerts.ts#weedManagementAlerts`. | **Reachable** |
| Forecast / work windows | `forecastWeatherWithConfidence` is read-only; `workWindowForDay` on `weather.ops` stream cached by `advanceWorkWindowNight`; `assessWorkWindow` combines smoke/lightning/trafficability. | `tools/registry/work-windows.ts`, `tools/work-window-gates.ts`, `workforce.ts`, `scheduler`. Night cache stores day+1 (rolls year). | **Reachable** (advisory only) |
| Wildfire smoke | `WILDFIRE_SMOKE_INDEX=80`; catalog event `wildfire_smoke` (annual 0.12); `events.ts` raises the work-window smoke index. | `events.ts` smokeWindow merge; `assessWorkWindow(..., activeEvents)`. | **Reachable** |

## Defects observed at the trigger layer

- The `assertFrostHarvestGateParity` assertion has zero callers in `src/` (and no test reference); it does not make the gate reachable by itself (F-04).
- `deepCompactionCarryover` is reachable only through `deepCompactionCarryoverAlerts`; the persisted field value is not rewritten (F-03).
- A scripted compound campaign armed in year 0 re-triggers in year 1 because the trigger compares `clock.day` without `yearIndex` (F-02).

## Reproduction instruction (not evidence)

Run a fixed-seed session (`seed:"1"`, standard opening, `realism_v1` for zones, 365 days) and call the event/campaign/field read tools at the relevant days. This is an instruction for a future authorised pass, not evidence in this report.

