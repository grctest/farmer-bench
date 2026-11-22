# Stage 7 — Caller-price rejection

Caller-trusted pricing has been removed from the real sale paths: a supplied `priceCents` is rejected by `sell_spot`, contract prices are rejected by `sign_marketing_contract`, and finished-good/forage sales use catalog prices. The engine quote is derived from market state plus reputation, not from the caller. The one exception is cosmetic: `place_limit_order` stores a caller `priceCents`, but because that tool never settles, the accepted value has no cash effect. Pricing integrity is therefore sound wherever money actually moves.

## What works

- `sell_spot` rejects any `priceCents` argument with `code:'INVALID_SALE'`, `field:'priceCents', reason:'spot price is engine-controlled'` (`src/farmbench/tools/registry/markets.ts:184-194`), then derives `price` from `counterpartySalePriceCents` (`:200-217`). The engine quote itself comes from `marketPrice(state.market, crop)` multiplied by a state-derived reputation multiplier (`src/farmbench/engine/market-system.ts:819-833`). [[lat.md/events-markets#Markets and prices]]
- Lot-level value is resolved from the inventory lot — `settledLotPriceCents` uses `valueCents`/`valueCentsPerUnit`/`settledValueFactor`/`qualityIndex` and the market price as floor (`src/farmbench/tools/registry/markets.ts:440-473`), so grade and drying cannot split across two lots.
- Other sale tools follow the same rule: `sign_marketing_contract` rejects `price`/`priceCents` and uses catalog base prices (`src/farmbench/tools/registry/markets.ts:860-878,886-920`); `sell_forage` uses catalog price adjusted by tested RFV (`:994-1005`); `sell_product` finished-good sales ignore `FINISHED_GOOD_PRICE_ARGS` and report `ignoredArgs` (`:81-88,1048-1077`).
- Buyer standing cannot be forged by a price: it is written only by `recordSaleReputation` (`src/farmbench/engine/reputation.ts:154-161`) and delivery-miss deltas (`src/farmbench/engine/market-system.ts:568-635`).

## What is broken or missing for an AI agent

- **The one accepted caller price is on a dead tool.** `place_limit_order` stores `amountCents: numberArg(input,'priceCents',0)` (`src/farmbench/tools/registry/markets.ts:775`) without an engine-quote check. It is harmless today only because no executor exists; wiring an executor without adding rejection would reintroduce a caller-price mint path.
- **The advisory bid is unlabelled.** `manage_markets action=bid` returns a bare `bidCents` (`src/farmbench/tools/registry/market-rhythm.ts:60`) with no `isSettlementPrice:false` marker. The number is engine-derived, but an agent comparing it to a caller price it could send to `place_limit_order` gets no guidance on which one the engine will honour.
- **No committed rejection test for the signal tools.** `tests/unit/engine/market-rhythm.test.ts:29-111` covers `reportStepBps`, `advanceMarketRhythmNight`, `cashBidCents`, `weightClassAdvice`, alerts, and `calendar` reachability — but never `action=bid`/`action=weight` through the dispatcher, and `tests/unit/tools/wave-c-integrity.test.ts:82-94` only asserts `fillSimulated:false`, not that a forged price is inert.
- **Advisory arithmetic tools still trust caller inputs by design.** `get_contractor_rate` and `get_transaction_friction` take `baseCents`/`buyCents`/`sellCents` from the caller (`src/farmbench/tools/registry/markets.ts:723-730,749-756`); these are read-only estimates and never post, but they can mislead an agent's margin calculation if presented as quotes.

## How to fix

1. Reject `priceCents` in `place_limit_order` with `INVALID_SALE`, or derive the threshold from `cashBidCents` server-side and expose the engine quote in the result.
2. Add `isSettlementPrice:false` and `enablingTool:'sell_spot'` to the `action=bid` result, and `enablingTool:'send_to_processing'` to `action=weight`.
3. Add dispatcher tests that (a) forge `priceCents` on `place_limit_order` and assert no ledger/cash change, (b) call `manage_markets action=bid`/`action=weight` and assert the advisory envelope, and (c) call `sell_spot` with a forged price and assert `INVALID_SALE`. [[lat.md/error-model#Tool result codes]]

## Evidence

- `src/farmbench/tools/registry/markets.ts:81-88,184-194,200-217,440-473,723-730,749-756,775,860-878,886-920,994-1005,1048-1077`; `src/farmbench/engine/market-system.ts:568-635,819-833`; `src/farmbench/engine/reputation.ts:154-161`; `src/farmbench/tools/registry/market-rhythm.ts:60`; `tests/unit/engine/market-rhythm.test.ts:29-111`; `tests/unit/tools/wave-c-integrity.test.ts:82-94`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
