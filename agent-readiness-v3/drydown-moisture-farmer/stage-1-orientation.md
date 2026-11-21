# Stage 1 — Orientation

## Intended behavior

The agent should open a season able to see field moisture estimates, humidity-driven drydown, and wet-holding clocks before it commits to any cutting or drying decision. `lat.md/crop-operations#Crop operations#Hauling and storage` says `estimateDrying` and `safeStorageMoisture` keep stored grain safe and that wet-holding clocks are tracked; `lat.md/weather#Weather and climate#Daily weather` supplies humidity; `lat.md/weather#Weather and climate#Field weather` supplies field-local inputs; `lat.md/tools#Agent tools#Observations` says the compact observation projects fields, alerts, notices, deadlines, and opportunities.

## What works now

- `get_field_status` returns per-field soil water, soil temperature, GDD, stage, zone and prescription detail (`src/farmbench/tools/registry/observability.ts:158-193`; probe: F-001, 40 ac, soilWaterMm 140, soilTempC 10, stage null on day 1).
- `get_weather_forecast {days:3}` returns per-day `relativeHumidityPct` point values with p10/p50/p90 confidence bands (`src/farmbench/engine/weather.ts#relativeHumidityForDay:157`, probe: day 2 RH 77% with 70.5/83.5 band). The humidity input to drydown therefore exists on the public surface.
- `get_inventory` returns raw inventory lots including `moisturePct`, `wetHoldingHours`, and `wetHoldingLimitHours` once a wet lot exists (`src/farmbench/tools/registry/observe.ts:333-357`; probe: harvested lot `L-WO-002` showed `moisture: 35`, grade `high moisture`).
- `buildObservation` projects notices and alerts, so `WET_HOLDING_LIMIT` and `SILO_HEATING` notices from the Night tick do reach the prompt (`src/farmbench/engine/observe.ts#buildObservation`, `market-system.ts:167-182,258-266`).
- `manage_storage {action:'estimate', cropId, bushels, moisturePct, temperatureC}` returns drying cost, shrink, drying hours, generic and crop-specific fuel ranges, storage headroom, and a `wetHoldingWindow` when the crop/moisture/temperature fall inside the catalog profile (`src/farmbench/tools/registry/storage.ts:869-995`). Fallback schemas expose every argument (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, and the per-tool entry for `manage_storage` includes `lotId`, `targetMoisturePct`, `cropId`, `temperatureC`).

## What is broken or missing now

1. **No field moisture estimate is exposed.** `get_field_status` rows have no moisture or drydown fields (`observability.ts:158-193`), `get_crop_guide` only says `moisture: safe storage ≤ 15%; high-moisture lots dock 6% (sample 12%)` (`observability.ts:1092-1097`), and `Observation` has no inventory/lot/moisture view (`src/farmbench/engine/observe.ts:436-500`, grep confirms zero `moisture` references in `observe.ts`). The moisture manager's primary decision variable is invisible until the grain is already cut.
2. **The real drydown estimate is computed too late.** `estimateHarvestMoisture` runs only inside harvest completion (`src/farmbench/engine/crop-completion.ts:322-352`) using `estimateFieldHarvestMoistureWithHumidityPct` and catalog bands. There is no pre-harvest call from any read tool.
3. **No moisture profit lever.** `get_profit_levers` / `visibleProfitOpportunities` returns poultry, crop, herd, processing levers but nothing for drying, aeration, or moisture (`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`; probe on seed 1). `ELEVATOR_REJECTED` is the only moisture hint, and it is a rejection, not a plan.
4. **Stale provenance string.** The grain-handling profile provenance still states relative humidity is not generated, while `dailyWeather` now emits it (`src/farmbench/catalog/data/grain-handling.json` provenance vs `weather.ts:103,157`). This misleads an agent reasoning about drydown fidelity.
5. **Wet-holding window is often unavailable.** In the seed-1 harvest probe the lot was 35% moisture, outside the corn `typical_harvest_moisture_pct` range, so `manage_storage estimate` returned `wetHoldingWindow: {status:'unavailable'}` (`storage.ts:940-962`; probe). The agent cannot pre-plan holding for the very lots most at risk.

## Exact fixes

- Add to `getFieldStatus.invoke` (`src/farmbench/tools/registry/observability.ts:158-193`) a per-field `moisture` block: `predictedHarvestMoisturePct`, `drydownRatePctPerDay`, `safeStorageMoisturePct`, and `daysToTargetMoisture`, computed by a shared export from `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` using `weatherForRunDay` and `getWeatherForecast`. Use the same inputs as harvest settlement so the prediction is not a second model.
- Add a `moisture` view to `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) listing bu lots with `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, and remaining hours, plus a `dry_batch` enabling hint when moisture exceeds `handlingProfile.elevator_drying_gate_pct`.
- Add a `dry_wet_grain` lever to `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` with `tool: 'manage_storage'`, `label: 'Dry wet grain before the elevator rejects it'`, and `requires: 'a bu lot above the elevator drying gate'`.
- Update the grain-handling provenance text to say humidity/VPD drydown is generated, and broaden `wetHoldingWindow` eligibility (`storage.ts:940-962`) to any wet lot with a profile, reporting the profile band even for out-of-range moisture.
