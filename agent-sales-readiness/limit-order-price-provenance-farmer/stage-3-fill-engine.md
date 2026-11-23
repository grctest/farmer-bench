# Stage 3 — Fill engine

The pivotal question: is there any live caller that fills a resting limit or stop order against the daily close? **No.** The engine does produce a deterministic nightly price path via `stepMarketPrices`, but no system reads `kind:'limit_order'` notices, no stop-order tool exists, and the source explicitly documents the fill engine as parked. The persona's fill leg is the central break in this loop.

## What works

- The price path itself is live and seeded: `createMarketSystem` calls `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)` (`src/farmbench/engine/market-system.ts:129-141`). `stepMarketPrices` only steps on `phase === 'evening'`, de-duplicates on `lastClose`, and evolves each crop price around `basePriceCents * seasonalMarketFactor(day)` with `RNG_STREAMS` `'markets'` shocks (`src/farmbench/engine/markets.ts:253-322`). [[lat.md/events-markets#Markets and risks#Markets and prices]] [[lat.md/simulation#Simulation core#Determinism]]
- The engine quote is consumable: `marketPrice` (`markets.ts:325-327`) and `counterpartySalePriceCents` (`market-system.ts:819-833`) are called by the spot-sale, futures-settlement and contract paths, and `settledLotPriceCents` grades the quote (`market-sale-paths.ts:109-190`). So a fill *could* be priced correctly if a caller existed.
- `marketCrop` normalizes aliases `corn_early → corn` and `winter_wheat → wheat` (`markets.ts:329-334`), which would let an order on a named crop share the commodity price path.

## What is broken or missing for an AI agent

- **F-02 — no fill caller exists.** Exhaustive greps for `limit_order`, `place_limit`, `fillSimulated`, `limitOrder`, `stopOrder`, `stop_order`, `stop_loss`, `triggerPrice` and `fillPrice` across `src/` return only the tool registration at `tools/registry/markets.ts:763,774,783` and a parked comment. The `SalePath` union includes `'limit'` (`market-sale-paths.ts:7-15`) but no function in `src/` consumes that variant, so the advertised sale path is a type-only placeholder.
- **F-02 — the source says so.** `src/farmbench/engine/marketing-contracts.ts:953-958`: "limit/STOP fill engine is parked — markets.ts carries spot closes and forward/HTA/basis/min-price rails only, with no intraday price-path seam for resting-stop fills. Parked for integration/follow-up." [[lat.md/events-markets#Markets and risks#Contracts and futures]]
- **No crossing logic.** A fill needs to compare a resting limit/stop price to `pricesCents[crop]` on a close and then call `sellSpotLot`. There is no comparison, no trigger evaluation and no order-side call site: `sellSpotLot` is invoked only by explicit sale handlers — `tools/registry/markets.ts:126,529,1005`, `tools/registry/advanced-systems.ts:529`, `tools/registry/logistics.ts:856`, `tools/registry/market-channels.ts:549`, `engine/marketing-contracts.ts:788` and `engine/perennial-blocks.ts:485` — none of which reads a resting order.
- Nothing surfaces a "filled" state transition, so even a hypothetical fill could not be observed in `buildObservation` (`engine/observe.ts:667`) or the notice stream without new wiring.

## How to fix

1. Add a `fillRestingOrders(state, seed, clock, catalog)` step in `src/farmbench/engine/market-system.ts` immediately after `stepMarketPrices` (`:135`) and register it in the canonical system order (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, [[lat.md/simulation#Simulation core#Tick ordering]]). It should evaluate `kind:'limit_order'` rows whose `dueDay` is reached, compare `amountCents` to the new close using the correct side, and emit a deterministic fill notice.
2. On a crossing, resolve quantity/lot from the order, derive the price from `counterpartySalePriceCents` + `settledLotPriceCents` and post through `sellSpotLot` (or a deferred variant onto `receivables`) so cash and reputation move exactly as they do for `sell_spot`.
3. Add a stop trigger field (`triggerPriceCents`) and a `place_stop_order` tool, or delete all stop-related documentation. Add a fixed-seed regression asserting that a seeded crossing produces a ledger entry and a non-zero `cashEffectCents`, not merely a notice.

## Evidence

Source-verified: `engine/market-system.ts:129-141,819-833`; `engine/markets.ts:253-334`; `engine/market-sale-paths.ts:7-15,109-190`; `tools/registry/markets.ts:95-148,518-538,763-788`; `engine/marketing-contracts.ts:953-958`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; exhaustive symbol greps across `src/` and `tests/`. Runtime seeded probe did not reach a fill (F-12).
