# Stage 6 - Finance path: does `createFinanceSystem` settle the announcement-driven price change into a real cash or receivable effect?

**Verdict: PARTIAL - the finance pass reprices market state, but it posts no cash or receivable. The cash effect exists only through a later sale, and the sale price is capped by lot book value.**

## What the docs promise

`lat.md/finance.md` §Night settlement: the finance composer sequences close-of-day obligations into postings. `lat.md/events-markets.md` line 7 says the market system steps prices on the evening close while night-only work lives in `createMarketSystem`, and that `finance` consumes the night-side settlements.

## What the code does

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `advanceMarketRhythmNight` at line 187, between the manure-storage and inventory-carry passes and before `covenantsNight`.
- `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` posts **no ledger entry**: it returns a state whose `market.pricesCents`/`basePricesCents` are stepped and whose `marketRhythm.appliedReports` is extended. No cash, receivable or payable account moves.
- Where the money can be realised: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (`sell_spot`, phase `E`) quotes `marketPrice(state.market, crop)`, so the post-report price reaches the sale. It then calls `src/farmbench/engine/markets.ts#sellSpotLot` -> `#spotQuoteForLot` -> `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- In `settledLotPriceCents` (lines 681-709), an ordinary crop lot with a booked value pays:
  `payable = Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`.
  A harvest lot's book value per unit is minted in `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` from the static catalog reference, `crop.base_price.amount_cents * settledValueFactor - dockage` (lines 1465-1469), not from the live market.
- Inventory NAV is book value: `src/farmbench/engine/scoring.ts#computeNav` sums `lot.valueCents` (lines 771-773). Market prices do not mark inventory up or down, so the report moves no NAV.
- `sell_spot` settles to `cash`; `receivables` is only used by deferred-sale channels (`sellSpotLot`'s `settlementAccount` parameter), not by the spot tool.

## What works

- The announcement price reaches the engine quote used by settlement, so a sale after a report does settle at the stepped market price when the market is the binding leg.
- Cash posting, ledger balance, friction and buyer-standing updates all run through the normal `sell_spot` path.

## What is broken or missing

- **F1 - book value caps the upside of a favorable announcement.** Because payable is `min(book, quote)`, a report that raises the quote above book changes nothing; a report that lowers the quote below book cuts proceeds. For a lot whose quote is at or above book, the announcement effect is pure downside. Since harvest books value from the static catalog base, the cap binds whenever the market trades above that base - exactly the favorable case. The announcement-timing persona is therefore structurally short-volatility: bounded upside, unbounded downside relative to the quote.
- The finance path itself is a **price-only** settlement: an agent that never sells gets zero cash, receivable, NAV or standing effect from any of the four reports. If the audit requires "real cash, receivable, NAV or buyer standing", the answer is: only through a sale; the report alone is not a settlement.
- **F2** - the day-210 report's livestock quotes have no consumer, so even a sale cannot realise it (livestock does not sell through `state.market.pricesCents`).
- No `@lat` marker on `advanceMarketRhythmNight`'s finance call site ties the report to a settlement contract; the docs describe it under markets, not finance.

## How to fix

- Give the announcement a realizable upside: settle ordinary lots at the grade-adjusted market quote when it is the post-report authority (or mark inventory NAV to a bounded market value), instead of truncating at static book value (F1).
- If the design intent is that reports are information risk only, document that explicitly and stop describing the report step as a tradable announcement effect; the current docs imply an edge the settlement cap removes.
- Wire or remove the livestock report (F2).

## Evidence

- `lat.md/finance.md` §Night settlement; `lat.md/events-markets.md` (lines 7, 55-65).
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 187).
- `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`.
- `src/farmbench/engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (lot value).
- `src/farmbench/engine/scoring.ts#computeNav` (inventory at `lot.valueCents`).
