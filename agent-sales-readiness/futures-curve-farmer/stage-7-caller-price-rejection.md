# Stage 7 — Caller-price rejection

The prompt requires confirming that a caller-supplied curve price is rejected in favour of the engine quote. For futures the answer is favourable, but for a subtle reason: there is no price argument to reject. `buy_futures` and `close_position` both derive prices from market state, and the public grain-sale paths independently refuse caller marks. This is a verified-working mechanic, not a defect.

## What works

- `buy_futures` never parses a `price`/`priceCents`/`entryPrice` argument; its quote is `marketPrice(market, marketCrop)` (`src/farmbench/tools/registry/markets.ts:1194`). The closed fallback schema for `buy_futures` lists `crop`, `qty`, `quantityBu`, `side`, `deliveryDay` (and generic keys) but **no price key** (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.buy_futures`; `input-schema-fallbacks.ts:7,11-13`), so a provider cannot even express a caller mark. Extra keys are not consumed by the handler.
- `close_position` likewise takes only `positionId`/`position` and computes `exitPrice = marketPrice(market, position.crop) ?? position.entryPriceCents` (`registry/markets.ts:1298-1314`); an agent-supplied `price` is ignored.
- The nightly mark in `enforceFuturesMaintenance` is state-derived (`src/farmbench/engine/market-system.ts:766-768`), and `counterpartySalePriceCents` (`market-system.ts:819-833`) explicitly says "the base always comes from market state, never from a caller" while applying only a state-derived reputation multiplier.
- Grain sale settlement enforces the same rule: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:101-119`) documents that "neither input can be set by a sale caller, so no caller mark can mint money through this path", with the lot's settled value authoritative and the market quote a grade-adjusted floor. [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **The rejection is vacuous for the persona (F-02).** There is no engine curve price to prefer: `marketPrice` is a single spot scalar (`markets.ts:325-327`). Rejecting a caller curve price in favour of a spot quote does not give the agent a term structure — it just guarantees every entry is spot.
- The forward roll tool still accepts a caller-supplied **fee** (`advanced-systems.ts:904`, `numberArg(input,'feeCentsPerUnit',0)`), so although the price is engine-derived, the cost side of a roll can be zeroed by a caller (F-04). Futures tools have no such fee arg because they have no fee at all (Stage 5).
- No rejection message tells the agent what price *was* used: `buy_futures` returns `data: { ...position, notionalCents }` (`registry/markets.ts:1284`), which includes `entryPriceCents` but does not label it as spot or identify an expiry quote as unavailable.

## How to fix

- Keep the engine-quote-only rule, but make it meaningful: add the expiry ladder to `marketPrice`-adjacent code (Stage 2) and have `buy_futures` return `priceSource: 'futures-curve'`, `expiryDay`, `quoteCents` and `rejectedCallerPrice` diagnostics.
- Remove the caller-supplied `feeCentsPerUnit` from `advanced-systems.ts:904` and derive it from `CONTRACT_FEE_BANDS` so the forward roll's cost cannot be chosen by the caller.
- Add a capability/exploit test asserting that a `buy_futures` call carrying `price: 1` and one carrying `price: 999999` produce the same `entryPriceCents` on seed 1. [[lat.md/validity-evidence#Capabilities and disclosure]]

## Evidence

- Source-verified: `registry/markets.ts:1189-1194,1202-1214,1284,1298-1320`; `input-schema-fallbacks.ts:7,11-13,345,524` and `input-schema-fallbacks.json tools.buy_futures`; `market-system.ts:766-768,819-833`; `market-sale-paths.ts:101-119`; `advanced-systems.ts:885,904-912`.
- Wiki links: [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/marketing-channels#Elevator and freight]], [[lat.md/validity-evidence#Capabilities and disclosure]], [[lat.md/events-markets#Markets and prices]].
- This is the one stage with a positive verdict: caller-price rejection is real and source-verified; the single `--seed 1` probe opened no futures, so no probe was needed to establish it.
