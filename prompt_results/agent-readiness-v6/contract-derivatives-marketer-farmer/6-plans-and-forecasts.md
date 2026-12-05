# Stage 6 — Plans and forecasts

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Tool / path | Registration | Handler / engine | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `record_marketing_plan` / `get_marketing_plan` (*) | info-economy orders 83/83.5 | strategy allowlist; ≤15 unique crops; acres>0, pcts ≤100, target price >0; notes ≤1000 chars truncated; revision monotonic from previous | n/a | info seam + top-level marketingPlan mirror | evaluation vs planted acres (65/20/15 weights, prior-year ×0.9) | **none — plans are intent records, no settlement authority (verified: no ledger writes in handlers)** | `info-economy.ts#record/get_marketing_plan`; `engine/marketing-plan.ts#createMarketingPlanRecord/#evaluateMarketingPlan/#normalizeMarketingPlanCrop` | source-verified | Pass |
| `submit_forecast` / `get_forecast_calibration` (*) | info-economy orders 84/84.5 | dated future target required; variable ranges validated (rain 0..100, temps −80..70, precip 0..500, price>0 + profiled subject); p10≤p90 when present; capped 500 retained (slice) | scoring on read (no Night writer needed) | submissions FC ids (length-based — L35-M4) | MAE/RMSE/bias/Brier + weather interval coverage (price intervals computed in `forecastIntervalCoverageAllVariables` engine helper; tool handler reports weather scope) | **none — forecasts never alter physics or prices (verified: state writes only submission lists)** | `info-economy.ts#submit_forecast`; `engine/marketing-plan.ts#createForecastSubmission/#forecastCalibrationReport` | source-verified | Partially — replay divergence L35-M5 |
| `manage_markets action=enable` (M/A/E) | market-rhythm order 114 | `enableMarketRhythm` stamps seam once (idempotent if present) | `advanceMarketRhythmNight` applies each report once via `id@yearIndex` markers | appliedReports | `MARKET_REPORT` notices; 7-day alerts only when enabled | price steps only — no direct cash posting | `market-rhythm.ts#enableMarketRhythm/#advanceMarketRhythmNight`; dispatcher `createSession` also stamps (`marketRhythmEnabledBy`) | source-verified | Pass |

## Trace

Plan coherence: `evaluateMarketingPlan` scores acreage match against *currently planted* acres from field stands, sale-share sanity, and strategy/contract-share coherence (forward strategy with <40% contract share mismatches; spot with >40% mismatches). No plan field reaches pricing/settlement code paths traced (sign/settle/roll/cancel read market state only).

Forecast scoring fidelity (**L35-M5**): price actuals come from `marketClosesForDay` replay = `createMarketState` + `stepMarketPrices` only. The live close additionally applies (a) event spike multipliers after the step (`market-system.ts:339-381`) and (b) Night rhythm report steps (`advanceMarketRhythmNight` modifies `pricesCents` directly). On spike/report days the replayed "actual" therefore differs from the close the agent actually traded against, and calibration error is measured against a synthetic path. Weather actuals use `dailyWeather(seed, targetDay)` (day-of-year) — consistent with the deterministic weather record design as documented; no divergence claimed there.

Horizon targeting: `horizonDays` → targetDay = day + horizon with no year wrap; day 350 + 30d → day 380 rejected by `createForecastSubmission` day≤365 validation instead of next-year day 15 (Low, folded into L35-M4/L1 fixes).

Report-day one-time effect (pass): `appliedReports` keyed `id@yearIndex`, checked in the Night filter; `createSession` stamps rhythm for every dispatcher session (`entryPath`/`marketRhythmEnabledBy` recorded), so raw-run hash divergence is confined to non-session paths as documented in lat.

## Gate verdict: Partially functional
