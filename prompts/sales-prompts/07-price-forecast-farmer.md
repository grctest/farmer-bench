# Prompt: The price-forecast farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Marketing plans` — how forecast-driven selling plans are supposed to work.
- `lat.md/information-programs.md` — what forecasts and intervals are promised to the agent.
- `lat.md/precision-agronomy.md` — which forecast variables are available and how they are used.
- `lat.md/validity.md` — how to verify a forecast actually changed a sale outcome.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a forecast-driven sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this forecast-led farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent submits price forecasts with intervals, reads calibration, and sells when the forecast favours a later or earlier date. It does not optimize crop inputs or livestock — turning forecast intervals into a timed sale is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether forecast-driven sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — can the agent see the forecast submission tools and any published intervals before planning a sale?
2. **Forecast variables** — does `ForecastVariable` include the `price` variable alongside the weather variables, and does a price forecast resolve against a real market close?
3. **Submission** — does `createForecastSubmission` accept a price forecast with an interval and persist it with live callers?
4. **Calibration** — does `forecastCalibrationReport` score price accuracy against the recorded nightly close as well as weather outcomes?
5. **Price path link** — does `stepMarketPrices` produce the close that the forecast is supposed to predict?
6. **Forecast-driven sale** — can the agent act on its forecast and realize a different sale price?
7. **Caller-price rejection** — is a caller-supplied forecast price rejected in favour of the engine-derived close?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the forecast-driven difference landing in cash, receivables, NAV or buyer standing, or is the forecast cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** price forecasts are now a scored variable, but the score may never change an executed sale price. Specifically verify:

- `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`, `#forecastCalibrationReport` — do forecast submissions and calibration score price against the nightly close, not just weather?
- `src/farmbench/engine/info-state.ts#ForecastVariable` — the union includes `price`; does `isPriceForecastVariable` gate a live scoring and sale path?
- `src/farmbench/engine/markets.ts#stepMarketPrices` — does a real evening close exist for a price forecast to predict?
- `src/farmbench/engine/info-network.ts` — are forecast variables actually surfaced to the agent through a live tool?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit weather-driven agronomy, fertility or livestock except where a forecast-driven sale directly changes them. The lens is whether price forecasts are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/price-forecast-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
