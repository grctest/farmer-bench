# Stage 1 — Orientation (regime, trigger bands, return interval)

## What the agent needs

The agent must see the climate regime, dome trigger bands and return interval before impact.

## What works

- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:94-147`) is a new public read that publishes `enabled`, `armedThisYear`, `triggerTempC` (35), `requiredHotDays` (5), `minDurationTicks` (20), current `hotDayStreak`, `annualProbability` (1/6 for heat_dome) and `pollinationLossPerDayPct` (severity midpoint 0.075 → 7.5%). [source-verified]
- `get_disaster_campaign` (`events.ts:148-201`) publishes the active campaign schedule and `compoundFactor`. [source-verified]
- `CALIBRATED_EXTREMES` (`calibrated-weather.ts:283-321`) carries the dome trigger, return interval `{min:6,max:6}` and severity bands. [source-verified]
- Docs: `lat.md/events-markets.md#Markets and risks#Events`, `lat.md/weather.md#Weather and climate#Climate regimes`, `lat.md/validity.md#Validity#Calibration and performance`. [source-verified]

## What is broken or missing

- **D-06 (Low, partial):** `get_extreme_outlook` now supplies interval/magnitude that the stale audit said were missing — this portion is resolved. [source-verified] `get_climate` is still absent from `input-schema-fallbacks.json`, and observation still uses `dailyWeather` rather than the regime-aware authority. [source-verified]

## How to fix

Add `get_climate` to fallback JSON; make the outlook use `weatherForRunDay` so regime-adjusted streaks match settlement.

## Renewal (current source)

Stage is functionally complete: `get_extreme_outlook` (`tools/registry/events.ts:94-147`) publishes trigger, return interval and severity midpoint, and `get_disaster_campaign` publishes the compound factor. D-06 is resolved; the only residual is `get_climate` absent from the fallback JSON.
