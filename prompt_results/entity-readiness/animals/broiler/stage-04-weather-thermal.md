# Stage 04 — Weather and thermal conditions: good and bad

## Scope

Broilers are highly heat-sensitive. Verify daily temperature and humidity reach `heatIntakeFactor` and are consumed by `advanceHerdForTick` so a hot spell cuts intake and gain and raises mortality; that good conditions are warm-but-moderated with ample water and bad conditions are a heatwave, cold brooder or ventilation failure; that `buildObservation` discloses an approaching heat window early enough to act; and that thermal stress shows up in the final carcass weight at sale rather than being cosmetic.

**Stage verdict: partially functional (source-verified).** Heat cuts gain and raises mortality, but the early heat-window alert omits broilers (**F-02**) and the heat bands are not species-scaled (**F-03**).

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Daily temp/humidity reach the heat factor | n/a (weather) | `dailyWeather`, `weatherForRunDay` | `DailyWeather.tMaxC`, `relativeHumidityPct` | `get_observation` weather | n/a | `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForRunDay` | source-verified |
| Heat intake factor computed from temp + humidity | `manage_livestock action=reserves` readout | `heatIntakeFactor` | `HEAT_BANDS` 32 °C onset, 38 °C floor, humidity uplift at 55/70/80% | `get_herd_status` | n/a | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `#HEAT_BANDS` | source-verified |
| Consumed on the tick for gain | tick | `herdDiscipline` -> `heatFactorForHerd`; `advanceHerdForTick` blends `discipline.gainMultiplier` with `thermalFactor` | `effectiveDiscipline.gainMultiplier` | `HUSBANDRY_DISCIPLINE` heat notice at tMax ≥ 32 | via lower weight gain | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Heat increases mortality | tick | `thermalReserveForHerd` (mortality 0.02/365 at ≥35 °C, health penalty 1), `consequenceMortality = (1-thermalFactor)*HEAT_CONSEQUENCE_MORTALITY_SHARE` | `thermalMortality`, `dHealth` | `HERD_ATTRITION` realised-loss notice | mortality write-down | `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay`, `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` | source-verified |
| Humidity compounds heat | tick | `thermalBandsForDay` humidity uplift; `heatIntakeFactor` humidity uplift | `thermalHealthPenalty += 1 / 0.6 / 0.2`; intake cut | heat notice | n/a | `thermalBandsForDay`, `heatIntakeFactor` | source-verified |
| Panting/ventilation relief | `manage_livestock action=microclimate {airflowHours}` | `microclimateFollowup` | `herd.ventilationAirflowHours` subtracted from heat factor (up to 0.12) | readout | n/a | `heatIntakeFactor` (`airflowHours`), `registry-livestock-husbandry.ts#microclimateFollowup` | source-verified |
| Shelter / shelterKind relief | `manage_livestock action=shelter {shelterKind}`; `create_housing` kind | `shelterFollowup`, `herdHousingSeams` | `herd.shelterKind` | `THERMAL_SHELTERED` notice | n/a | `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd`, `#shelterThermalRelief` | source-verified |
| Approaching heat window disclosed | `get_observation` | `observe-alerts.ts` `herd:heat_window` | n/a | **layer only** (1-day lookahead); feedlot 5-day | n/a | `src/farmbench/engine/observe-alerts.ts#herdObservation` (lines 2018–2080) | source-verified |
| Thermal stress reaches the carcass weight at sale | `send_to_processing`, `process_livestock` | `meatChickenGrade` (weight/is health/FCR), `avgWeightKg` cap from gain | persisted `avgWeightKg`, `healthPct` | grade A/B/C/processing | payout difference | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`, `#livestockProductLotAmounts` | source-verified |

## Trace

- **Exposed:** no new tool; heat is exogenous weather consumed by the tick. `manage_livestock action=microclimate` (airflowHours) and `action=shelter` are the mitigation levers; `create_housing` kind `brooder` yields `shelterKind: 'barn'`.
- **Reachable:** levers accept validated values; heat at ≥32 °C always applies to every species via the always-on `herdDiscipline` leg (`gainMultiplier: heatFactor` even for unmanaged herds).
- **Executed:** `heatFactorForHerd` → `heatIntakeFactor` → `discipline.gainMultiplier` and `thermalFactor`; `thermalReserveForHerd` also feeds `thermalMortality`, `thermalHealthPenalty` and `consequenceMortality`.
- **Effective:** a hot day cuts daily gain (0.06 kg/day cap × factor), reduces `avgWeightKg` and raises Night mortality. `avgWeightKg` is what the processing grade and payout use, so the effect is real, not cosmetic.
- **Observable and recoverable:** the tick emits `HUSBANDRY_DISCIPLINE` heat notices at tMax ≥ 32 with the factor and relief note; `get_herd_status` shows health; `manage_livestock action=microclimate` and `create_housing` can mitigate.
- **Settled and durable:** thermal stress alters persisted head (mortality) and persisted weight; nothing is cosmetically reset.
- **Repeatable:** the heat path is a pure function of the seeded day's weather, so any hot day repeats identically from the seed.

## Findings

- **F-02 (Medium):** the forward-looking `herd:heat_window` alert is emitted only for `layer` (1-day lookahead, message about egg output) and `feedlot` (5-day lookahead). Broilers share the 32 °C intake band but get no early warning; the agent must notice temperature through `get_observation` weather/`get_crop_guide` or predict it, so an approaching heat window can cost weight and lives before the agent acts.
- **F-03 (Medium):** `HEAT_BANDS` (intake onset 32 °C, mortality onset 35 °C) and `thermalBandsForDay` are species-agnostic; `heatIntakeFactor` takes no species. Broilers share the cattle thresholds and only differ through `SPECIES_HEAT_RECOVERY_SHARE.broiler = 0.35` (shelter relief), so the model does not reflect broilers' real heat sensitivity.
- **Note (not a finding):** `baselineHeatFactor` in `advanceHerdForTick` only applies to layers without a management seam; for broilers the heat factor already comes from `herdDiscipline`, so it is not double-counted.

## Regression scenarios

- **Positive:** same seed with a 36 °C day -> broiler `effectiveDiscipline.gainMultiplier < 1` and the day's weight gain is lower than the same herd on a 25 °C day; `get_observation` includes the `HUSBANDRY_DISCIPLINE` heat notice.
- **Negative:** setting `ventilationAirflowHours: 16` on the hot day raises `heatIntakeFactor` toward 1 and lowers the gain cut; a hot-day `thermals` test asserts broilers receive a `herd:heat_window` alert (fails today -> F-02 regression).
