# Stage 6 — Signal-to-sale

This is the decisive stage for the persona: can noisy advice or a rumour be acted on to realize a different sale price? No. The advice read and rumour briefing are returned as observations and are not persisted into farm state; the sale path takes only the engine quote, the graded lot's settled value and catalog terms. There is genuine price movement in the market (`stepMarketPrices` runs nightly), so timing could matter in principle — but no tool accepts a signal, signal id, or expected direction/magnitude as an input to a sale decision.

## What works

- Price formation is live and deterministic: `createMarketState` opens the market (`src/farmbench/engine/markets.ts:192`), `stepMarketPrices` advances it (`:253`), and `createMarketSystem` calls the step each night (`src/farmbench/engine/market-system.ts:102,135`). [[lat.md/events-markets#Markets and prices]]
- `get_market_prices` and `get_market_offers` let the agent observe the current spot and forward terms (`src/farmbench/tools/registry/observe.ts:743,1321-1351`), and `get_advice` returns a seeded noisy read of the corn spot (`info-advice.ts:131-136,184,250`). An agent can therefore read both a quote and a noisy signal.
- A sale is a real mutation: `sell_spot` resolves a quote, prices the specific graded lot via `settledLotPriceCents`, and calls `sellSpotLot`, which debits cash, decrements inventory and records the lot's book value reduction (`src/farmbench/tools/registry/markets.ts:201-210,437-473,518-538`; `src/farmbench/engine/markets.ts:409-445`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **There is no signal-to-sale edge anywhere in code.** `get_advice` stores only `adviceVisits`, `rumours` and `knowledgeFlags` (`info-advice.ts:227-232`); `get_observation` emits rumours as response data (`src/farmbench/tools/registry/observe.ts:266-270`). No sale handler reads either field: `sell_spot` builds price from `counterpartySalePriceCents` and `settledLotPriceCents` (`src/farmbench/tools/registry/markets.ts:201-210,437-473`), and `sign_marketing_contract` explicitly requires engine-set prices (`markets.ts:793-891`). The module header in `src/farmbench/engine/info-network.ts:4-7` confirms the design is observation-only.
- **No action carries the signal's identity.** Neither `sell_spot` nor `sign_marketing_contract` nor `open_negotiation` accepts a `signalId`/`sourceId`/`rumourTag`, so there is no audit trail connecting a decision to the information that motivated it. A counterfactual "advice-led vs naive" run cannot be distinguished in state.
- **The only price-action tool is a no-op.** `place_limit_order` records intent as a dated notice and never moves cash or inventory (`src/farmbench/tools/registry/markets.ts:763-769`); its fallback schema accepts `priceCents` (`input-schema-fallbacks.json`, key `place_limit_order`), inviting an agent to "act" on a signal by parking a limit order that can never fill.
- **Information-value tooling is descriptive.** `get_value_of_information` reports sensors, subscriptions, scouting and forecast calibration but returns no sale action (`src/farmbench/tools/registry/info-value.ts:67-115`), so even the tool named "value of information" cannot convert a signal into proceeds.

## How to fix

1. Persist a bounded `lastPriceSignal` (source, topic, value, accuracy, bias, lag, observedDay, seed) in the info-network state from `get_advice` (`info-advice.ts:227-232`), and persist an accepted rumour from `get_observation` (`observe.ts:266-270`).
2. Add a sale-decision tool (or optional `signalRef` on `sell_spot`/`sign_marketing_contract`) that reads the stored signal, records which signal informed the timing, and returns the engine quote unchanged — preserving caller-price rejection while making the decision observable.
3. Make `place_limit_order` either fill against the nightly stepped price on a seeded path or explicitly advertise itself as notice-only in the opportunity/alerts surface.
4. Extend `get_value_of_information` (`info-value.ts:67-115`) with an actionable recommendation whose `enablingTool` is the sale path, and add a seed-1 counterfactual test that an advice-led agent realizes a different sale price or NAV than a naive seller.

## Evidence

Source-verified: `markets.ts:192,253`; `market-system.ts:102,135`; `tools/registry/observe.ts:743,1321-1351`; `info-advice.ts:131-136,184,227-232,250`; `tools/registry/markets.ts:201-210,437-473,518-538,763-769,793-891`; `engine/markets.ts:409-445`; `info-network.ts:4-7`; `info-value.ts:67-115`. Runtime dispatcher probe unavailable (environment EIO), see F-13.
