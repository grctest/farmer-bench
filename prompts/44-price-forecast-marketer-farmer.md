# Prompt: The price-forecast marketer farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a forecast-driven seller** whose edge is timing — submitting price forecasts, scoring their accuracy, running a marketing plan, and selling into strength on report days and cash bids. The purpose is to find out whether this narrower forecasting tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — Marketing plans, Elevator and freight, Forward contracts and collections.
- `lat.md/events-markets.md` — Markets and prices, Market report rhythm, Supply shocks and competitors.
- `lat.md/information-programs.md` — Advice and rumours, Sensors and subscriptions (noise on market signals).
- `lat.md/finance.md` — Lifecycles and reports (receivables valuation).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — markets tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a forecast-driven seller is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this well-timed farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys market information, submits forecasts, scores its own accuracy, follows a marketing plan, and times spot and forward sales around report days and cash bids. It holds no derivatives positions, runs no livestock, and buys no land — forecast accuracy is the whole edge, and unlike the contract marketer it tests the information-to-timing path rather than the contract mechanics.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — price paths, report-day calendars, cash bids; does the agent see volatility bands and weight-class advice?
2. **Information** — advice sources with bias, rumour reliability, sensor/subscription noise reduction on market signals.
3. **Forecasts** — forecast submissions, accuracy scoring, and whether accuracy feeds anything beyond a score.
4. **Marketing plans** — plan records, evaluation against outcomes, and replanning after variance.
5. **Timing** — report-day price steps, seasonal factors, delivery-window discipline, competitor and shock context.
6. **Execution** — spot sales against graded lots, forward offers, and collection of what was sold.
7. **Profit** — does a fixed-seed 365-day year reward accurate forecasts and good timing through realised price, or is timing luck?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a well-timed year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/marketing-plan.ts#` (`createMarketingPlanRecord`, `evaluateMarketingPlan`, `createForecastSubmission`).
- `src/farmbench/engine/market-rhythm.ts#` (`MARKET_REPORTS`, `reportStepBps`, `advanceMarketRhythmNight`, `cashBidCents`, `weightClassAdvice`), `src/farmbench/engine/markets.ts#` (`createMarketState`, `stepMarketPrices`, `seasonalMarketFactor`, `sellSpot`, `sellSpotLot`), `src/farmbench/engine/market-system.ts#` (`applyDeliveryWindowMisses`).
- `src/farmbench/engine/info-network.ts#` (`PUBLISHED_ADVICE_SOURCES`, `adviceBiasScore`, `rumourReliability`, `adviceConflictDiscount`, `knowledgeFlagReduction`), `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#` (`subscriptionNoiseMultiplier`, `SUBSCRIPTION_CATALOG`), `src/farmbench/engine/competitor-arena.ts#` (`createCompetitorSystem`, `competitorJitter`), `src/farmbench/engine/supply-shocks.ts#` (`supplyShockPriceMultiplier`, `rationedSupplyQuantity`).
- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`manage_markets`), `src/farmbench/tools/registry/info-advice.ts#`, `src/farmbench/tools/registry/info-value.ts#` — are forecasts, plans, and signal purchases registered with usable schemas?
- `src/farmbench/engine/observe.ts#buildObservation` — do report days, bid moves, forecast errors, and plan variance surface with enabling tools before the sale is mistimed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit contract mechanics, hedging margin, production depth, or land deals except where a timing decision directly changes them. The lens is whether forecasting and timing are live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/price-forecast-marketer-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
