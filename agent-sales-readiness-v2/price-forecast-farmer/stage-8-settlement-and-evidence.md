# Stage 8 — Settlement and evidence

A forecast-led strategy is only real if a fixed-seed year shows the forecast-driven difference in cash, receivables, NAV or buyer standing. Price accuracy against closes is now verifiable, but no committed artifact shows a forecast changing a sale, and the published seed 1 is still unprofitable.

## What works

- Forecast accuracy is reproducible: `forecastCalibrationReport` uses the session seed and the same `stepMarketPrices` close series as settlement (`src/farmbench/engine/marketing-plan.ts:51-119,398-434`). A fixed-seed probe (when I/O permits) could verify MAE/RMSE against the published path.
- Sales settle real cash/inventory/reputation through `sellSpotLot` (`src/farmbench/engine/markets.ts:528-560`) and ledger posting; caller prices cannot override (`src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/finance#Ledger]]
- The reference year now has profitable seeds: `docs/reference/scripted-year-baseline.json:16-44` — seed 1 −470,673¢, seeds 2/3 +883,993¢ / +1,511,275¢, with `profitable` flags checked bidirectionally. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- There is no forecast-led driver/scenario. `docs/reference/scripted-year-baseline.json:47-336` lists mechanic scenarios (grain sale, limit order, futures/options, etc.) but none submit a forecast or gate a sale on one; no `forecast_led` driver exists under `src/farmbench/runner/`.
- No validity gate compares outcomes with vs without price forecasts. The V1–V9 set (`src/farmbench/validity/gates.ts`, [[lat.md/validity#Publication gates]]) and calibration bands (`src/farmbench/validity/calibration.ts:309-732`) would pass a cosmetic forecast channel unchanged.
- Because Stage 6 has no forecast→sale link, even a perfect forecast cannot change NAV; seed 1 cannot reward the strategy.

## How to fix

After Stage 6 lands, add a `forecast_led` driver that submits price forecasts and executes forecast-gated sales through public tools; publish a baseline JSON with NAV/cash deltas and a forecast-band assertion. Add a validity evidence item running two fixed-seed seasons differing only in forecast submissions and failing closed unless the forecast arm shows a correctly-signed cash/NAV delta. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- `src/farmbench/engine/marketing-plan.ts:51-119,398-434`; `src/farmbench/engine/markets.ts:528-560`; `src/farmbench/engine/market-sale-paths.ts:101-153`.
- `docs/reference/scripted-year-baseline.json:16-44,47-336`; `README.md:3-5`.
- Probe unavailable: all `--seed 1` bun invocations failed with EIO/`Input/output error`; no runtime result fabricated.
