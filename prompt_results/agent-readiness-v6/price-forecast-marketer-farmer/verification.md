# Verification

## What was verified

- Tool registration and provider visibility for the forecast-driven seller surface:
  `manage_markets`, `get_advice`, `buy_sensor`, `subscribe`, `get_subscriptions`,
  `get_value_of_information`, `submit_forecast`, `get_forecast_calibration`,
  `record_marketing_plan`, `set_marketing_plan`, `get_marketing_plan`, `sell_spot`,
  forward/HTA contract and elevator logistics entries.
- Live Night callers: `advanceAdviceNight` and `advanceMarketRhythmNight` are both called
  in `src/farmbench/engine/finance-system.ts:197-199`.
- Report-day opt-in and once-per-year idempotency (`appliedReports` keyed `id@yearIndex`).
- Engine-quoted settlement and caller-price containment (`sellSpotLot`,
  `markets.ts:942-949`).
- Forecast validation, retention and scoring path; marketing-plan alias parity.

## What was not verified

- No fixed-seed 365-day dispatcher run. Runtime behaviour is **not re-probed**.
- Persona profitability is **not established**; source arithmetic cannot prove a
  dispatcher path succeeds.
- I did not execute `bun test`, the check chain, a model provider or the lat CLI.

## Queries used

- `grep "advanceMarketRhythmNight|enableMarketRhythm|advanceAdviceNight" src/farmbench`
- `grep "marketRhythmToolEntries|infoEconomyToolEntries|infoAdviceToolEntries|infoValueToolEntries" src/farmbench`
- `grep "spotQuoteForLot|sellSpotLot" src/farmbench`
- `grep "export function dailyWeather|weatherForStateRead|weatherForRunDay" weather.ts`
- Direct reads of `marketing-plan.ts`, `market-rhythm.ts`, `info-advice.ts`,
  `info-economy.ts`, `info-value.ts`, `markets.ts` and `markets-tool-sell-spot.ts`.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all stage gates and 5 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 (prior notes used only for context) |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365
days. Runtime: not re-probed.
