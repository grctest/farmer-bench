# Stage 2 — Planting gate

The persona respects frost-tender planting gates. This is the strongest link in the chain: `frostPlantingGate` is a real blocking gate invoked by the planting tool, with an explicit override. Its reachability is good; its calibration and coverage are not.

## What works

- `frostPlantingGate` (`src/farmbench/engine/water-rights.ts:661-708`) is a real function: for a tender crop with effective forecast ≤ 2 °C it returns `gated:true, requiresOverride:true` (or `gated:true` with a `frost_override` warning when `override:true`) and a `failedStandRisk` of 0.3 (frost) or 0.65 (freeze). Non-tender crops return `gated:false`. [[lat.md/land-water#Irrigation hazards and frost]]
- The planting tool calls it at `src/farmbench/tools/registry-work-order-planting.ts:721-727`, feeding `frostAdjustedForecastMinC(field, forecastMinC)` (`:716-720`) so a protected structure's buffer is credited. When `requiresOverride`, it returns `code:'FROST_RISK'` with `forecastMinC`, `protectedBufferC`, `coveredAcres`, `effectiveForecastMinC`, `failedStandRisk` and warnings (`:728-744`) and creates **no** work order. That is a genuine gate, not a notice.
- The crop list is reachable. `FROST_TENDER_CROPS` (`water-rights.ts:639-645`) = pumpkin, dry_bean, potato, corn_early, sugar_beet — all valid catalog ids (`src/farmbench/catalog/schemas.ts:43-59`) — and `plant_field` accepts them through the catalog-validated path.
- The enabling arguments are exposed: `plant_field`'s fallback schema includes `frostOverride`, `frost_override`, `forecastMinC`, `forecast_min_c`, `cropId` and `fieldId` (`src/farmbench/tools/input-schema-fallbacks.json`; [[lat.md/tool-domains#Schema fallbacks]]). An agent can pass a forecast and an override through the public surface.
- Cold soil temperature is a separate **warning** (`registry-work-order-planting.ts:600-613`), so the two cold-related signals are intentionally distinguished: cold soil warns, forecast frost blocks. [[lat.md/crops#Planting timing and weather losses]]

## What is broken or missing for an AI agent

- **The gate rarely binds on its own.** If the caller omits `forecastMinC`, the tool falls back to `dailyWeather(context.seed, state.clock.day).tMinC` — today's *realized* minimum (`registry-work-order-planting.ts:709-715`). April/May/June monthly tMin normals are +5/+11/+16 °C (`src/farmbench/engine/weather.ts:77-82`), so the ≤ 2 °C trigger is uncommon in typical planting windows. A gate that almost never fires is not a decision the agent can practice.
- **`corn` is missing from the tender list.** `CROP_IDS` has both `corn` and `corn_early` (`catalog/schemas.ts:44-45`), but only `corn_early` is in `FROST_TENDER_CROPS` (`water-rights.ts:639-645`). Planting full-season `corn` into frost is ungated. [[lat.md/land-water#Irrigation hazards and frost]]
- **`failedStandRisk` never resolves into a stand failure.** The gate reports 0.3/0.65 failed-stand risk, but `frostPlantingGate` has no caller that applies that probability to the stand (the only callers are the two crop tools). With an override, the risk is printed and the stand is planted unharmed; the forecast is not carried onto the stand for the later kill gate.
- **Forecast is not auto-consumed.** The tool does not call `get_weather_forecast` itself; the agent must read the forecast and pass the number. With no forecast passed, the gate silently uses the realized same-day low, which is not "ahead of" anything.

## How to fix

- Default the gate to a forecasted night low (wire `forecastWeatherWithConfidence` into the tool context) rather than `dailyWeather(...).tMinC` of the current day, and record the forecast value used in the result data.
- Add `corn` to `FROST_TENDER_CROPS` (or document why full-season corn is exempt and gate it with a crop-specific threshold).
- Persist `failedStandRisk` / `frostOverride` on `effectData` at planting and have the agronomy kill gate read it, so overriding a frost forecast carries a real, auditable stand-risk consequence (see F-06 in [findings-and-fixes.md](findings-and-fixes.md)).
- Return `enablingTool: 'get_weather_forecast'` in the `FROST_RISK` rejection when no forecast was supplied.

## Evidence

Source-verified: `water-rights.ts:639-645,661-708`; `registry-work-order-planting.ts:600-613,709-744,772`; `catalog/schemas.ts:43-59`; `weather.ts:77-82`; `input-schema-fallbacks.json` (`plant_field`). [[lat.md/land-water#Irrigation hazards and frost]] [[lat.md/crops#Planting timing and weather losses]] Runtime probe unavailable (environment EIO), see folder README.
