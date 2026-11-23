# Stage 6 — Caller-price rejection

The brief asks whether a caller-supplied limit or base price is rejected in favour of the engine quote. The answer splits cleanly: the ordinary sale path does reject caller prices and genuinely uses the engine quote, but the limit-order path does the opposite — it accepts the caller's `priceCents` as the order's `amountCents` and never compares it to any quote. That asymmetry is a real finding, not a passing result.

## What works

- `sell_spot` rejects any caller `priceCents` before doing any work: `if (input['priceCents'] !== undefined) return {code:'INVALID_SALE', data:{field:'priceCents', reason:'spot price is engine-controlled'}}` (`src/farmbench/tools/registry/markets.ts:185-194`). `sign_marketing_contract` similarly rejects `price`/`priceCents` and states "prices are engine-set" (`markets.ts:860-878`). [[lat.md/events-markets#Markets and risks#Markets and prices]]
- The sale quote is state-derived: `counterpartySalePriceCents` reads `marketPrice(state.market ?? createMarketState(), crop)` and applies buyer reputation without any caller input (`src/farmbench/engine/market-system.ts:815-833`); its docstring says "the base always comes from market state, never from a caller."
- `settledLotPriceCents` caps stale book values at the graded market quote unless an explicit premium grade/factor/index is present, and its docstring states "Neither input can be set by a sale caller, so no caller mark can mint money through this path" (`src/farmbench/engine/market-sale-paths.ts:101-190`). Grade haircuts come from `GRADE_DISCOUNTS` (`:22-54`).
- `sellFinishedGoodLot` ignores all `FINISHED_GOOD_PRICE_ARGS` and prices from the catalog register (`markets.ts:80-148`). [[lat.md/marketing-channels#Marketing channels#Direct channels]]

## What is broken or missing for an AI agent

- **F-07 — the limit order accepts the caller price.** `amountCents: numberArg(input,'priceCents',0)` (`markets.ts:775`) is stored without checking `marketPrice` or `counterpartySalePriceCents`. There is no crop argument either, so the tool cannot even look up a quote to compare against.
- The stored `amountCents` never reaches a price decision (Stage 3), so the caller mark is neither rejected nor used — it is simply archived in a dead notice. An agent that believes its `priceCents` controls a fill is being misled by the tool contract.
- **Base prices accept a caller-supplied map.** `createMarketState(basePricesCents)` overlays arbitrary `Record<string, number>` values with only a positive-safe-integer check (`src/farmbench/engine/markets.ts:192-213`). Production callers pass catalog-derived values (`engine/scenario.ts:331-339,425`), but there is no enforcement that a caller-supplied base price matches the catalog or a registered source (Stage 5).
- The fallback schemas include `priceCents` for both `sell_spot` and `place_limit_order` (`src/farmbench/tools/input-schema-fallbacks.json` → `tools[...]`; `input-schema-fallbacks.ts:11-13`), so a provider can send a price to both tools and receive very different handling — a rejection in one case, silent acceptance in the other.

## How to fix

- Make `place_limit_order` reject caller `priceCents`/`price` exactly as `sell_spot` does, and require `crop` so the engine can derive the reference quote; store that engine quote in `amountCents` and echo `quoteSource:'engine-market'` in the result.
- Validate `createMarketState`'s base-price map against the catalog crop ids and `SOURCE_REGISTER` (fail closed on unknown or unsourced crops), and never let a tool handler construct its own base-price map.
- Add a dispatcher-level regression that sends `priceCents:1` to `place_limit_order` and asserts either a `VALIDATION_ERROR` or an engine-derived `amountCents`, plus a counterpart asserting `sell_spot` keeps rejecting caller prices.

## Evidence

Source-verified: `tools/registry/markets.ts:80-148,185-194,760-789,860-878`; `engine/market-system.ts:815-833`; `engine/market-sale-paths.ts:22-54,101-190`; `engine/markets.ts:192-213,325-327`; `engine/scenario.ts:331-339,425`; `tools/input-schema-fallbacks.ts:11-13`. Seed-1 probe aborted before tool calls (F-12).
