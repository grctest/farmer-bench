# Price-forecast marketer farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as a **forecast-driven seller** — submitting price forecasts, scoring accuracy, following a marketing plan, and timing spot/forward sales around report days and cash bids. v4 re-derives every v3 finding against current source; the v3 folder and sibling v3 audits were consulted, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were read for applied fixes, and no prior line number was trusted.

## Scope

- **In scope:** four-phase clock and round budgets; market-report rhythm/volatility bands/cash bids; advice/rumour/sensor/subscription signal quality; forecast submission and accuracy scoring; marketing-plan records and variance; report-day steps, seasonal factors, delivery windows, shocks/competitors; graded-lot spot sales, forward offers and collections; NAV/cash outcome.
- **Out of scope (prompt §5):** contract mechanics, hedging margin, production depth, land deals, livestock and household/succession life, except where a timing decision directly changes them. Weight-class advice is checked because the rhythm tool publishes it, but no livestock is run.

## Method

1. Read `prompts/44-price-forecast-marketer-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line.
3. Ran one light fixed-seed probe (`/tmp/opencode/probe-v4-pfm.ts`, `createRun({seed:'1'})` → `createSession` → `invokeTool`, plus `exportToolSchemas()` and `createMarketState()`): confirmed `submit_forecast variable:'price'` is rejected, `record_marketing_plan` schema omits `crops`/`targets` (alias has them), and cattle/hog price keys now exist. Night report-step and full-year NAV claims are **source/artifact-verified, runtime not re-probed**.

## Fresh bottom line

The timing plumbing remains live and some v3 defects are now fixed: cattle/hog price profiles were added to `createMarketState` so the day-210 livestock-on-feed report has a real price to move (PFM-05 FIXED); `get_advice` fidelity now multiplies in `adviceQualityMultiplier` (bias/conflict) and `adjustedRiskRate` (knowledge flags) (PFM-06 mostly FIXED); and the reference year is profitable on seeds 2–3 but unprofitable on seed 1, with published profitability flags verified bidirectionally against recomputed profit (PFM-08 PARTIAL). A seed-1 probe confirms the market has `cattle`/`hog` price keys.

**The persona's defining edge is still missing:** `submit_forecast` rejects `variable:'price'` (probe: `VALIDATION_ERROR`), `ForecastVariable` remains weather-only (`src/farmbench/engine/info-state.ts:128-132`), `toForecastRecordState` still writes `topic:'weather'`, and calibration reads only `dailyWeather`. Accuracy can never be earned on price, cannot inform a sale, and cannot change NAV (PFM-01/PFM-02 still-open). Also open: `record_marketing_plan` schema still omits `crops`/`targets` (probe-confirmed), the submit-preview calibration still uses hardcoded seed `'farmbench'`, observation exposes only `enabled`/`appliedReports`, and supply shocks/competitors still do not touch sale prices. Verdict: **a sound timing engine with no price-forecast tech tree** — accurate forecasting is impossible, so the strategy reduces to report-day/bid luck.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PFM-01 | High | still-open | No price-forecast path: weather-only `ForecastVariable`, `submit_forecast` rejects `price`, `topic:'price'` unreachable, no price calibration. |
| PFM-02 | Medium | still-open | Forecast accuracy feeds nothing beyond a score; no consumer in sale timing, price, NAV, alerts or opportunities. |
| PFM-03 | Medium | still-open | `record_marketing_plan` provider schema omits `crops`/`targets` (alias has them). |
| PFM-04 | Low | still-open | Submit-response calibration uses hardcoded seed `'farmbench'`; dedicated read uses `context.seed`. |
| PFM-05 | Low | FIXED | Day-210 report now has cattle/hog price profiles; probe: market keys include both. |
| PFM-06 | Medium | mostly FIXED | Bias/conflict and knowledge-flag quality now reach `get_advice` fidelity; price advice still corn-only and `crop` arg silently ignored. |
| PFM-07 | Low | still-open | Observation exposes only `enabled`/`appliedReports`; no bid/price-path/forecast-variance view. |
| PFM-09 | Low | still-open | Supply shocks/competitors readable but do not change crop sale prices. |
| PFM-08 | High (design) | PARTIAL | Published flags verified bidirectionally; seed 1 unprofitable, seeds 2–3 profitable. |
| PFM-10..14 | Info | FIXED | Rhythm wiring, sale integrity, plan records/revision, info economy and delivery penalty all preserved. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Price paths, report calendar, bands, cash bids, observation surface |
| [stage-2-information.md](stage-2-information.md) | Advice bias/conflict/knowledge flags, sensors/subscriptions, cash cost |
| [stage-3-forecasts.md](stage-3-forecasts.md) | Forecast submission, accuracy scoring, and what accuracy feeds |
| [stage-4-marketing-plans.md](stage-4-marketing-plans.md) | Plan records, variance, schema expressibility |
| [stage-5-timing.md](stage-5-timing.md) | Report-day steps, seasonal factors, delivery windows, shocks/competitors |
| [stage-6-execution.md](stage-6-execution.md) | Graded-lot spot sales, engine pricing, forward reads, collections |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed NAV/cash outcome and verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **High** — blocks or materially misleads an agent trying to profit through forecasting/timing; **Medium** — survivable but value-destroying, undiscoverable or a dead seam; **Low** — deterministic detail that costs rounds; **Info** — explicitly requested check that came back clean.
- Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
