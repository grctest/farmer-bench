# Stage 7 — Decision effect: does a forecast change a work order or marketing decision with observable value?

## Documented contract

- `lat.md/marketing-channels.md#Advice-led spot decisions`: paid analyst signals are bounded decision inputs on the spot sale, not memo-only labels; a fresh persisted price signal shifts the engine quote, stale/forged/non-price references never move settlement (`ADVICE_SALE_PRICE_CAP_BPS` = 100 bps).
- `lat.md/weather.md#Work windows` and `lat.md/land-water.md`: seeded forecast minima gate frost-sensitive work; a caller-supplied forecast cannot clear frost risk.
- `lat.md/marketing-channels.md#Marketing plans`: plans and forecasts are explicitly "intent records, not settlement authority".

## Source-verified trace

**Engine-generated forecast → work order (real decision effect):**
`tools/registry-work-order-harvest.ts#forwardHarvestForecastMinC` (`:208-228`, called at `:521,862`) runs `forecastWeatherWithConfidence` over a 0–4 day horizon, takes the coldest `point.tMinC`, and feeds `frostHarvestGate` (`:533-540`). A cold forecast returns `FROST_RISK` requiring an override (`:541-549`). Comment at `:512`: "Seeded weather is authoritative; a caller forecast cannot clear frost risk."

**Engine-generated forecast → advisory:**
`tools/registry/field-work-advisory.ts:198-255` turns forecast tMin/tMax/precip/humidity into pest pressure and a confidence from the p90−p10 band; `lat.md/precision-agronomy.md#...` documents its `forecastUnavailableReason` when no forecast can be produced.

**Paid advice signal → settlement (observable value, different channel):**
`engine/market-advice.ts#adviceSaleDecision` (`:485`) + `#adviceSalePriceMultiplier` (`:521`, cap `ADVICE_SALE_PRICE_CAP_BPS` at `:65`) are consumed by `tools/registry/markets-tool-sell-spot.ts:157,703-712` and `tools/registry-work-orders.ts:994,1030-1031`. A delivered fresh price signal from `get_advice` shifts the realized `sell_spot` quote by at most 1%.

**Submitted forecast → decision:** none found. `engine/marketing-plan.ts#evaluateMarketingPlan` (`:257-329`) scores only acreage/sale-share/strategy; it never reads `info.forecastSubmissions`. No work-order or sale path reads submitted forecasts.

## What works

- Forecasts do have observable decision value in the system — but through the **engine-generated seeded forecast** (frost harvest gate, pest advisory) and the **paid `get_advice` signal** (bounded spot-price shift). An agent playing the season sees real consequences of these.

## What is broken / missing for an AI agent

- **Agent-submitted forecasts have zero decision effect**: `submit_forecast` only stores a record and returns calibration metrics; nothing downstream consumes `info.forecastSubmissions` except the three read/calibration surfaces. The skill score cannot change a work order, a marketing decision, or the farm's NAV. If the benchmark intends forecast skill to matter, this is a cosmetic mechanic; if it intends a self-assessment readout, the docs should say so plainly (they currently call it skill "scoring" without consequence).
- The paid price signal that *does* move settlement is not the same channel as a `submit_forecast` price forecast — an agent may conflate them.

## Fix

If skill should matter, feed `forecastCalibrationReport` into `evaluateMarketingPlan` (e.g., a bounded advisory standing or grade modifier) and/or a disclosed `get_forecast_calibration` advisory used by a marketing tool. Otherwise add an explicit doc sentence: "Submitted forecasts are a self-assessment calibration readout; only seeded engine forecasts and paid advice signals affect decisions." Keep the seeded/caller-supplied frost-gate separation intact.
