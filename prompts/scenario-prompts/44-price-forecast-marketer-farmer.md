# Prompt: The price-forecast marketer farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a forecast-driven seller** whose edge is timing — submitting price forecasts, scoring their accuracy, running a marketing plan, and selling into strength on report days and cash bids. The purpose is to find out whether this narrower forecasting tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/marketing-channels.md` — Marketing plans, Elevator and freight, Forward contracts and collections, Direct channels.
- `lat.md/events-markets.md` — Markets and prices, Supply shocks and competitors, Market report rhythm.
- `lat.md/information-programs.md` — Advice and rumours, Sensors and subscriptions, Information dating.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Lifecycles and reports, Night settlement.
- `lat.md/weather.md` — Forecasts, Daily weather.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — market, information, logistics, observation, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this well-timed farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent buys market information, submits forecasts, scores its own accuracy, follows a marketing plan, and times spot and forward sales around report days and cash bids. It holds no derivatives positions, runs no livestock, and buys no land — forecast accuracy is the whole edge, and unlike the contract marketer it tests the information-to-timing path rather than the contract mechanics.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — `get_market_prices`, `manage_markets action=calendar|bid|weight`, and `get_observation`; verify current prices, seasonal/report context, noisy bids, weight-class advice, inventory, and delivery windows.
2. **Information** — `get_advice topic=price`, `buy_sensor`, `subscribe`, `get_subscriptions`, and `get_value_of_information`; verify source bias/accuracy, lag, freshness, conflict discounts, sensor/subscription noise reduction, owner hours, and cash cost.
3. **Forecasts** — `submit_forecast variable=price` and `get_forecast_calibration`; verify subject/date/value validation, bounded retention, deterministic close replay, MAE/RMSE/bias, and whether accuracy changes anything beyond a descriptive score.
4. **Marketing plans** — `record_marketing_plan`, its `set_marketing_plan` alias, and `get_marketing_plan`; verify revisions, crop/acre/share validation, duplicate aliases, and the actual evaluation basis. Do not assume the current coherence grade measures realized price or outcome variance.
5. **Timing** — `manage_markets action=enable`, Night `advanceMarketRhythmNight`, `stepMarketPrices`, and `seasonalMarketFactor`; verify opt-in, once-per-year report steps, report/crop mapping, shocks, competitor effects, and alerts before sale.
6. **Execution** — `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, and direct channels; verify graded-lot quotes, caller-price rejection, delivery bookings/windows, receivables, collections, missed-window standing/penalties, and once-only settlement.
7. **Profit** — reconcile information spend, forecast/plan records, actual sale price, freight/queue/dockage, receivables, cash, and NAV across accurate, inaccurate, and no-information controls; separate timing support from persona economics.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, dry-run behavior, idempotency, and rollback.
- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/market-rhythm.ts#cashBidCents`, and `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` — action schemas, crop/species aliases, read-only truth, and noise boundaries.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `src/farmbench/engine/info-network.ts#adviceObservation`, `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, and `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` — source fidelity, lag/freshness, hidden-truth leakage, cost, live callers, and whether the price topic is corn-only despite crop-specific forecast subjects.
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`, and `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` — forecast IDs, date/horizon validation, retention, deterministic replay against the same catalog/seasonal price path used by live markets, cross-year weather targets, and whether scores feed decisions or settlement.
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`, `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord`, and `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan` — `record_marketing_plan`/`set_marketing_plan` parity, revision identity, evaluation inputs, and caller-authored economics.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`, `src/farmbench/engine/markets.ts#stepMarketPrices`, and `src/farmbench/engine/markets.ts#seasonalMarketFactor` — live Night caller, opt-in state, once-only report application, and market-state persistence.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, `src/farmbench/engine/markets.ts#spotQuoteForLot`, and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — quote/settlement parity, grade and buyer standing, caller-price rejection, units, and inventory consumption.
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, and `src/farmbench/engine/market-system.ts#settleDueProcessing` — delivery penalties, receivable creation/collection, schedule IDs, and duplicate settlement.
- `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem`, `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — live market context, actionable observations, balanced cash/receivables, and NAV durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit contract mechanics, hedging margin, production depth, or land deals except where a timing decision directly changes them. The lens is whether forecasting and timing are live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/price-forecast-marketer-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`.
Changed files: `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/info-advice.ts`.
Resolved since audit: PFM-07 is fixed - `buildObservation` projects `forecastSubjects`/`forecastCount`/`forecastSpreadPct`; price-subject validation, plan alias parity and caller-price rejection fixed. The audit's old line cites are stale.
Still open (High): PFM-08 - no fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day; information price movement is a separate seam (`ADVICE_SALE_PRICE_CAP_BPS`).
