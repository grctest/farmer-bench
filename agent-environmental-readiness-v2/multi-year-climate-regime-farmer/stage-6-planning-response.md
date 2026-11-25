# Stage 6 — Planning response (multi-year-climate-regime farmer)

**Stage question:** does the agent's crop and planting choice change with the regime and show up in yield?

Verdict: **Physics response is functional; planning response is not agent-mediated.**

## What works

- The regime reaches yield through the unified weather fold: `weatherForRunDay` (`weather.ts:1465`) feeds `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:34-67`), which produces `localWeather`, `fieldAirTemp` and soil water/temperature flux; agronomy applies `dailyQualityProduct` and stress factors (`agronomy.ts:615-989`). Yield settlement uses `yieldPotential × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts:813-816`; `lat.md/crops#Yield and harvest`).
- Planting timing and weather-loss curves are live and reachable: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#calibratedPlantingYieldFactor`, `#floweringHeatYieldFactor`, `#crustingEmergenceLossFraction`; their outputs are surfaced in `FieldObservation` (`observe.ts:167-176`) and work-order advisories (`registry-work-order-planting.ts:289`). A drought/heat regime that lowers rain/raises temperature therefore changes real quality/yield on a planted field.
- `get_field_status` exposes `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `floweringHotDays`, `crustLossPct`, `replantRecommended` (`observe.ts:167-176`), so an agent can react to the regime's consequences after planting.

## What is broken / missing

1. **No regime-aware planning tool (Medium-High).** No tool consumes `get_climate` to recommend a crop or planting date; `get_climate` is read-only and returns no guidance (`advanced-systems.ts:1667-1698`). `src/farmbench/tools/registry/field-work-advisory.ts:202-204` passes climate to weather for advisory computation but does not branch on `regime.kind`. The agent must infer the plan itself with no explicit link.
2. **No `growingSeasonShiftDays` effect (Medium-High).** A cool/heat regime that should shift the season length changes only temperature and precipitation (Stage 3); planting-window boundaries and GDD targets do not move, so a "cool season baseline" plan has no lever.
3. **Cool branch unreachable (High).** Because `climate-cool.annual_probability = 0`, none of the above planning responses can be exercised for cool at any seed.

## How to fix

- Add a `get_climate_plan` / `plan_field_season` tool in `advanced-systems.ts` that joins `state.climate.regime`, the catalog definition, `timing-curves` optimum windows and `crop` catalog data into a bounded recommendation, and register it in the fallback schema.
- Apply `growingSeasonShiftDays` to `phenology.gddForDay` and `timing-curves` planting windows.
- Restore a non-zero cool probability (Stage 2) before claiming cool-aware planning works.

Cross-refs: [[lat.md/crops#Planting timing and weather losses]], [[lat.md/information-programs#Advice and rumours]], [[lat.md/weather#Climate regimes]].
