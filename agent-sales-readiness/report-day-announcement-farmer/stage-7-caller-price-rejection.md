# Stage 7 — Caller-price rejection

This stage passes cleanly. `sell_spot` explicitly rejects a caller-supplied `priceCents`, derives the quote from engine state (the very prices the report step mutates), and settles through the graded `sellSpotLot` path into cash/receivables, inventory reduction, ledger postings, and buyer standing. Forged prices cannot enter the announcement strategy.

## What works

- `sell_spot` rejects any `priceCents` argument with `INVALID_SALE` and the reason `spot price is engine-controlled` (`src/farmbench/tools/registry/markets.ts#sell_spot:185-194`). The fallback schema still lists `action` for the tool but the handler's rejection is the authority ([[lat.md/tool-domains#Schema fallbacks]]). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- The accepted quote is engine-derived: `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` at `:201-205`, with a catalog base-price fallback only when the quote is non-positive (`:206-217`). `counterpartySalePriceCents` reads `marketPrice(state.market, crop)` and applies a reputation multiplier (`src/farmbench/engine/market-system.ts:819-833`), so neither caller nor buyer can forge it.
- `settledLotPriceCents` folds the lot's settled value/grade/quality and `marketPriceCentsPerUnit: price` into `effectivePrice` (`src/farmbench/tools/registry/markets.ts:440-480`), and that effective price is passed to `sellSpotLot` (`:518-538`). The result echoes both `priceCentsPerUnit` and `effectivePriceCentsPerUnit` (`:658-660`), so the agent can see what it got.
- Settlement is real: `sellSpotLot` posts `cash`/`receivables` debits and a `crop_sales` credit through `postLedgerEntry` and reduces the lot (`src/farmbench/engine/markets.ts:445-501`); `assertLedgerBalanced` guards every state check ([[lat.md/finance#Ledger]]). Buyer standing moves through `recordSaleReputation` (`registry/markets.ts:539-543`) and delivery-miss deltas (`:632-653`). [[lat.md/marketing-channels#Forward contracts and collections]]
- The same anti-forgery pattern is used by sibling sale tools: `sign_marketing_contract` rejects `price`/`priceCents` (`registry/markets.ts:860-878`), `sell_forage` and `sell_product` ignore caller prices (`:950,1038`), and `sellFinishedGoodLot` publishes `FINISHED_GOOD_PRICE_ARGS` that are never honoured (`:80-151`).

## What is broken or missing for an AI agent

- **`cashBidCents` is not the settlement price.** The `manage_markets bid` action returns a ±2% noisy bid (`src/farmbench/engine/market-rhythm.ts:132-147`), while `sell_spot` settles at the market quote adjusted by grade/friction (`:440-480`). An agent that plans margins from the bid rather than `get_market_prices` will mis-estimate proceeds by up to ~2% plus fees. The tool description calls it "noisy", but the result has no explicit `isSettlementPrice:false` marker.
- **No report-specific price provenance in the result.** The sale result shows `priceCentsPerUnit` and `effectivePriceCentsPerUnit` but not whether the quote had just been stepped by a report, so the agent cannot attribute a favourable fill to the announcement without cross-referencing `appliedReports` and the day itself.
- `place_limit_order` is explicitly notice-only (`fillSimulated:false, cashEffectCents:0`, `registry/markets.ts:769-786`). A report-timing agent must use `sell_spot`/contracts, not limit orders, to actually capture the step. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## How to fix

- Add `quoteSource:'market_state'`, `settlementPrice:effectivePrice`, and optional `appliedReportId`/`stepBps` to the `sell_spot` result, and label the bid result as advisory only.
- Add a regression test that a forged `priceCents` (and aliases such as `unitPriceCents`) is rejected and that proceeds equal `paidQuantity × engineQuote ± documented grade/friction`, with a post-report quote as the fixture.
- Keep the existing engine-controlled quote path unchanged; it is the strongest part of this sales tech tree.

## Evidence

Source-verified: `registry/markets.ts:80-151,185-194,200-217,440-484,518-543,658-660,769-786,860-878,950,1038`; `market-system.ts:819-833`; `markets.ts:325-327,445-501`; `market-rhythm.ts:132-147`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
