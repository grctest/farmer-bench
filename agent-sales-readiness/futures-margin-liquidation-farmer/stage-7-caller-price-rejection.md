# Stage 7 — Caller-price rejection

The agent may attempt to supply an entry or mark price to influence settlement. For the futures path this is correctly prevented: entry, exit and liquidation marks all come from `marketPrice` on engine market state, the margin rate is a module constant, and the only tool that accepts a caller `priceCents` (`place_limit_order`) explicitly never fills or moves cash. The gap is observability of the engine quote, not trust in caller input.

## What works

- **Entry price is engine-derived:** `buy_futures` calls `marketPrice(market, marketCrop)` at `src/farmbench/tools/registry/markets.ts:1194` and never reads any caller `priceCents`/`entryPriceCents`; the fallback schema for `buy_futures` contains no price key (`input-schema-fallbacks.json`). [[lat.md/events-markets#Markets and prices]]
- **Exit price is engine-derived:** `close_position` uses `marketPrice(market, position.crop) ?? position.entryPriceCents` at `registry/markets.ts:1313-1315`; the fallback is the stored entry, not a caller value.
- **Liquidation mark is engine-derived:** `enforceFuturesMaintenance` uses `marketPrice(next.market, position.crop) ?? position.entryPriceCents` at `src/farmbench/engine/market-system.ts:766-768`, after `stepMarketPrices` has advanced the close on that tick (`:135-150`).
- **Rates are constants, not inputs:** `FUTURES_INITIAL_MARGIN_RATE` and `FUTURES_MAINTENANCE_MARGIN_RATE` live at `src/farmbench/engine/markets.ts:46,49`; no tool argument overrides them. [[lat.md/events-markets#Contracts and futures]]
- **The one caller-price tool is inert:** `place_limit_order` (`registry/markets.ts:763-788`) stores `amountCents` from caller `priceCents` as a notice-only scheduled item and returns `fillSimulated:false, cashEffectCents:0`; it posts no ledger entry and opens no position. It cannot mint cash or forge a fill.
- Ledger `validateEntries` (`ledger.ts:373-391`) rejects non-integer, non-positive or unknown-account amounts, so even a forged price that reached a posting could not emit an invalid entry.

## What is broken or missing for an AI agent

- **No quote read tool.** The agent cannot inspect `marketPrice` before trading; there is no `get_market_price`/`get_futures_quote` in the registry (Stage 1), so price rejection is verifiable only from source or from the `buy_futures` result's `entryPriceCents`.
- The `price_spike` event multiplies the stepped close by 1.15 on new-close days (`market-system.ts:143-153`), which then feeds liquidation marks; this is engine-derived but invisible to the agent, so a liquidation can occur on a mark the agent never saw.

## How to fix

- Add a read-only `get_market_price` tool returning `marketPrice(state.market, crop)` plus the last close metadata, and include that mark in the observation's futures block.
- Surface the price-spike-adjusted mark in `Observation` on event days so forced-liquidation prices are explainable after the fact.

## Evidence

Source-verified: `registry/markets.ts:763-788,1194,1313-1315`; `market-system.ts:135-153,766-768`; `markets.ts:46,49`; `ledger.ts:373-391`; `input-schema-fallbacks.json` (`buy_futures` keys). No runtime probe (EIO), see folder README.
