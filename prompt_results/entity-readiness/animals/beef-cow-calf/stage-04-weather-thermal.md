# Stage 4 — Weather and thermal conditions: good and bad

Scenario reasoned about (not run): seed `beef-cow-calf-audit-7`, ruleset
`realism_v1`, canonical opening, 365 days. Runtime not re-probed.

**Verdict: fully functional in source** for the thermal legs that exist
(intake, fertility, gestation loss, mortality bands, seasonality). No stage-4
finding of its own; BF-02 adjusts the *feed→gain* interaction.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Daily seeded weather (temperature, humidity, precipitation, wind, GDD) | `src/farmbench/engine/weather.ts#dailyWeather`, `relativeHumidityForDay`; regime-aware `weatherForStateRead` | source-verified |
| The livestock tick uses the single weather authority | `src/farmbench/engine/livestock.ts#createLivestockSystem` (`weatherForRunDay`) → `advanceHerdForTick` | source-verified |
| THI heat stress cuts intake from 32 °C, floors at 0.7 by 38 °C, humidity compounds | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `HEAT_BANDS` (`intakeOnsetC: 32`, `intakeFloorC: 38`), `HEAT_INTAKE_FLOOR` | source-verified |
| THI heat stress cuts conception/fertility from 27 °C, floor 0.5 by 38 °C | `heatFertilityFactor`, `HEAT_BANDS.fertilityOnsetC/fertilityFloorC`, `HEAT_FERTILITY_FLOOR` | source-verified |
| Heat raises early embryonic/gestation loss, bounded at 0.15 | `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `gestationLossProbability` (cap 0.25 including other factors) | source-verified |
| Gestation loss is drawn at term on the `livestock` stream | `advanceHerdGestation` (`uniform(seed,'livestock',day,phase,'gestation',herd.id)`) | source-verified |
| Heat/mortality bands and shelter relief | `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (`HEAT_BANDS.healthOnsetC/mortalityOnsetC`), `advanceHerdForTick` thermal reserve path | source-verified |
| Heat danger is shown to the agent | `Observation.herds[].thi`, `heatDanger`, `windChillC`, `coldDanger`, `thermalThreshold` | source-verified |
| Forecast bands reach observation | `weatherOutlook` / `forecastOutlook` through `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` | source-verified |
| Seasonality is real state the agent can plan around | `weatherMonthForRunDay`, climate regime on `state.climate`, pasture growing season `isPastureGrowingSeason` | source-verified |

## Complete trace

- **Tool/schema:** no direct weather mutation tool; reads via
  `get_observation` / `get_climate`; `manage_livestock action=shelter` and
  `action=microclimate` set shelter/ventilation inputs the heat factor reads.
- **Registration/availability predicate:** shelter/microclimate live in
  `manage_livestock` (herd-gated).
- **Handler:** `manage_livestock` shelter/microclimate handlers in
  `registry-livestock.ts` / `registry-livestock-husbandry.ts`.
- **Engine mutation:** `herd.shelterKind`, `herd.ventilationAirflowHours`,
  `herd.creepZoneWarmed`, `herd.thermalFactor`, `herd.healthPct`, `herd.head`.
- **Scheduler/Night caller:** `advanceHerdForTick` every phase; thermal mortality
  folds into `settleMortality` on Night.
- **Persisted state/invariants:** `shelterKind` enum checked by the herd
  invariant; thermal fields are read-only projections written each tick.
- **Observation:** herd `thi`/`heatDanger`/`coldDanger`; forecast bands; weather
  card.
- **Ledger/NAV settlement:** heat losses are posted as realized losses /
  `HERD_ATTRITION` notice on the Night path; no direct cash entry for heat.

## Good vs bad conditions (source-derived)

- **Good:** moderate temperatures (< 27 °C), pasture in season, water not
  frozen → no intake/fertility penalty, pasture growth adds feed.
- **Bad:** a heatwave (≥ 32 °C) cuts intake and fertility and raises loss
  chance; a wet cold snap (≤ −15 °C / −20 °C bands) adds health/mortality
  penalties; a drought raises water need and drops pasture regrowth.

## Notes

- The heat legs use dry-bulb thresholds with THI only for fertility; humidity is
  folded into intake by additive uplift bands. This is documented as
  provisional in the source.
