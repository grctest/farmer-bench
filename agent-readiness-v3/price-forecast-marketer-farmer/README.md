# Agent readiness review v3 — the price-forecast marketer farmer

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: submit price forecasts, score their accuracy, run a marketing plan, and sell into strength on report days and cash bids. This is a genuine re-derivation from current source and seed-1 probes, not a copy of any v1/v2 audit. The sibling v3 folders `contract-derivatives-marketer-farmer/` and `identity-preserved-contract-grain-farmer/` were read for reference only; no v1/v2 folder exists for this scenario name.

## Scope

- In scope: the four-phase/365-day clock and round budgets; market-report rhythm, volatility bands and cash-bid reads; advice/rumour/sensor/subscription signal quality; forecast submission and accuracy scoring; marketing-plan records and variance; report-day price steps, seasonal factors and delivery-window discipline; spot sales against graded lots and forward-offer reads; NAV/cash outcome of the whole loop.
- Out of scope (prompt section 5): contract mechanics, hedging margin, production depth, land deals, livestock and household/succession life, except where a timing decision directly changes them. Weight-class advice is checked because it is published by the market-rhythm tool, but no livestock is run.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`). Focus: `lat.md/marketing-channels.md#Marketing plans`, `#Elevator and freight`; `lat.md/events-markets.md#Markets and prices`, `#Market report rhythm`, `#Supply shocks and competitors`; `lat.md/information-programs.md#Advice and rumours`, `#Sensors and subscriptions`; `lat.md/finance.md#Lifecycles and reports`; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/scoring.md`, `lat.md/invariants.md`.
2. Adopted the persona with fixed seed `1` and no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool` (`/workspace/.tools/bun`, workdir `/workspace/farmer-bench`), advancing phases through the public `end_phase`/`end_day` tools. One execution probe injected a disclosed synthetic graded corn lot (`INV-probe-corn`, 1000 bu, grade `2`, moisture 14%) into `session.run.state.inventory` to reach the sale path; no source, catalog, or `lat.md/` file was changed.
3. Traced every section-3 stage for exposure, reachability and real state mutation/settlement, and verified every named section-4 source symbol against current code (no v1/v2 line numbers trusted).

Probe files (outside the repository): `/tmp/opencode/probe-pfm-{a,b,c,d,e,f}.ts`.

## Bottom line (FRESH)

**The timing plumbing works; the forecasting tech tree does not exist.** The market-rhythm layer is auto-seeded by `createSession` (`src/farmbench/runner/dispatcher.ts:366`), all four published report days fire exactly once at Night with real price steps and `MARKET_REPORT` notices (`src/farmbench/engine/market-rhythm.ts:78`, `src/farmbench/engine/finance-system.ts:121`; probe C: seed-1 steps `-30/-34/-91/-83` bps), the cash bid and weight-class tools are reachable (`src/farmbench/tools/registry/market-rhythm.ts:20`), paid information charges real cash and lowers noise (probe C: `market_news` cost 24,000¢, analyst visit waived to 0¢, fidelity 0.65), spot sales are engine-priced with grade/shrink/friction and delivery enforcement (probe D: caller `priceCents` rejected, engine quote 472¢ settled at 448¢ effective), plans record/revise/score (probe B: revisions 1→2→3), and missed delivery windows cost standing once (probe F: 70→64 plus a notice).

**What breaks the persona's edge:** `submit_forecast` accepts only weather variables and rejects `price` (probe B: `VALIDATION_ERROR`); `ForecastVariable` has no price member (`src/farmbench/engine/info-state.ts:128`), `toForecastRecordState` hardcodes `topic:'weather'` (`src/farmbench/tools/registry/info-records.ts:137`), `forecastCalibrationReport` scores only `dailyWeather` (`src/farmbench/engine/marketing-plan.ts:282`), and nothing consumes a calibration outside read tools. So forecast accuracy cannot be earned on price, cannot inform a sale, and cannot change NAV — the agent is reduced to report-day and bid timing luck. Additional gaps: the primary `record_marketing_plan` provider schema omits `crops`/`targets`; the submit-response calibration uses a hardcoded `'farmbench'` seed (probe C: 9.8¢ MAE vs the correct 10.4¢); the day-210 report moves no price because cattle/hog are absent from market state; and the reference year is still unprofitable (probe E: −5,407,987¢ on a no-op seed-1 year; scripted baseline −5,634,594¢).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PFM-01 | High | NEW | No price-forecast path: weather-only `ForecastVariable`, `submit_forecast` rejects `price`, `topic:'price'` unreachable, no price calibration |
| PFM-02 | Medium | NEW | Forecast accuracy feeds nothing beyond a score; no consumer in sale timing, price, NAV, alerts or opportunities |
| PFM-03 | Medium | NEW | `record_marketing_plan` provider schema omits load-bearing `crops`/`targets` (alias `set_marketing_plan` has them) |
| PFM-04 | Low | NEW | `submit_forecast` embeds calibration scored with hardcoded seed `'farmbench'`; contradicts `get_forecast_calibration` on seed 1 |
| PFM-05 | Low | NEW | Day-210 `livestock_on_feed` report applies and notifies but moves no crop price (cattle/hog absent from market state) |
| PFM-06 | Medium | NEW | Bias/conflict/knowledge-flag helpers dead in the live advice path; `get_advice` price topic is corn-only |
| PFM-07 | Low | NEW | No forecast-variance or bid/price-path view in observation; marketing levers crowded out of the four-item opportunity slice |
| PFM-09 | Low | NEW | Supply shocks and competitors are readable but do not change crop sale prices; only input costs and contractor capacity move |
| PFM-08 | High (design) | still-open | Seed-1 year loses ~$54k with no profitability floor; external yield/cost calibration required |
| PFM-10 | Info | FIXED | Market rhythm auto-seeded; report calendar/bands/bid/weight tools exposed and reachable; report steps settle nightly |
| PFM-11 | Info | FIXED | Spot sales engine-priced; caller price rejected; graded-lot, drying, shrink, friction and delivery enforcement all real |
| PFM-12 | Info | FIXED | Marketing plans record, revise with monotonic revision, and evaluate against planted acres |
| PFM-13 | Info | FIXED | Paid advice/subscriptions/sensors charge real cash and reduce noise; hidden truth stripped from published advice |
| PFM-14 | Info | FIXED | Delivery-window misses penalize buyer standing once with a deterministic notice |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Price paths, report calendar, volatility bands, cash bids, seasonal profiles, weight-class advice, observation surface |
| [stage-2-information.md](stage-2-information.md) | Advice sources and bias, rumours, sensor/subscription noise reduction, real cash cost |
| [stage-3-forecasts.md](stage-3-forecasts.md) | Forecast submission, accuracy scoring, and what accuracy does or does not feed |
| [stage-4-marketing-plans.md](stage-4-marketing-plans.md) | Plan records, coherence evaluation against planted acres, replanning and variance |
| [stage-5-timing.md](stage-5-timing.md) | Report-day steps, seasonal factors, cash-bid cadence, delivery windows, shock/competitor context |
| [stage-6-execution.md](stage-6-execution.md) | Graded-lot spot sales, engine pricing, forward-offer reads, collections |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day cash/NAV outcome, calibration blocker, verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes |

## Severity legend

- **Critical** — crashes a run or mints money from caller input. None found in this scenario.
- **High** — blocks or materially misleads a competent agent trying to profit through forecasting/timing.
- **Medium** — survivable but value-destroying, undiscoverable, or a dead/partial seam.
- **Low** — deterministic but inconsistent detail that costs rounds or violates stated design.
- **Design** — intentional mechanic requiring external data or a product decision to become profitable.
- **Info** — explicitly requested check that came back clean.
- **FIXED** — was broken in the v1/v2 global history and is verified working in current code plus probe.
- **still-open** — known gap requiring external data/product decision.
- **NEW** — surfaced by this audit.
