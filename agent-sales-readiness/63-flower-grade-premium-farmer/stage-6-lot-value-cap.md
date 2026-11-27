# Stage 6 — Lot value cap

A booked lot value must be a cost basis that can only reduce, never exceed, the graded engine quote. This is correctly implemented and caller-forge closed.

## What works

- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) computes `gradeAdjustedMarketPriceCents` first (`:133-136`) and returns a zero payable price when it is ≤0 (`:139-147`), before any book-value handling.
- It resolves a booked per-unit value from `valueCentsPerUnit`, `valueCents/quantity`, `settledValueFactor × basePrice` or `qualityIndex × basePrice` (`:166-178`), then returns `applyCounterpartyTerms(Math.max(1, Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)))` (`:188-199`). The payable price is therefore the lower of book and graded quote.
- `source: 'lot-value' | 'market-grade'` (`:103-109`) lets observation report which branch priced the lot; `spotQuoteForLot` propagates it (`markets.ts:650-659`, `observe-views.ts:654-655`).
- Counterparty terms are applied **after** the grade floor (`:148-162`) with a penalty per unit, so standing cannot lift a downgraded lot above the quote base.
- All inputs are engine-derived: `sell_spot` builds them from lot state (`markets.ts:632-649`) and `sell_direct` from lot state plus catalog standing (`market-channels.ts:765-776`).

## What is broken or missing for an AI agent

- The cap is real but unobservable for flowers: no flower lot exists, so no `lot-value` vs `market-grade` source can be published.
- `gradeAdjustedMarketPriceCents` uses the 5% default for a florist grade (`grade-discounts.ts:64`), so the "graded quote" cap is wrong by construction even if a flower lot were minted (F-01).
- A caller cannot set book value through sale args, but `valueCentsPerUnit` is a stored lot field; any future flower finishing path must write it from state, not caller input (compare `value-added-processing.ts:612-616`, which derives it from consumed source value).

## How to fix

1. Add the four florist grade keys (F-01) so the cap uses the correct graded quote.
2. Publish `source` and `gradeAdjustedMarketPriceCents` for flower lots in `buildSalesObservationSlices` (`observe-views.ts:634-663`).
3. Assert in a seed-1 probe that a `florist_c` lot's payable price ≤ its graded quote and ≥1.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:103-109,123-208`; `engine/markets.ts:632-659`; `tools/registry/market-channels.ts:765-776`; `engine/observe-views.ts:634-663`; `engine/grade-discounts.ts:64`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { lotId: '<florist-c-lot>', quantity: 10, valueCentsPerUnit: 99999 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: payable = `min(book, graded quote)` at `market-sale-paths.ts:188-199`, caller value ignored. [[lat.md/enterprise-economics#Chains and sale paths]]
