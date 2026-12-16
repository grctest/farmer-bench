# Caller floor and grade arguments

Covers `lat.md/events-markets.md#Markets and prices` and
`lat.md/design-decisions.md#Gameability resistance` (committed-artifact) against source
(source-verified).

## Caller prices never settle

In `sellSpotLot` (`src/farmbench/engine/markets.ts` around line 1037):

- `settlementPriceCents = effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived
  ? authoritativePriceCents : priceCentsPerUnit`.
- The authoritative price is the engine's graded quote (`spotQuoteForLot`), and a
  caller-supplied price is used only when the caller marks it state-derived (forward
  contract delivery). Even then a `sample`-grade lot settles at the engine quote.
- An unpriced crop throws `UNPAID_CROP`-style `ToolInputError` (`UNPRICED_CROP`): caller
  price cannot settle a sale.

## Echoed arguments

`IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) lists the discarded
price/floor keys; the spot tool collects supplied ones with
`ignoredSalePriceArgs` (`markets-tool-sell-spot.ts:106`) and returns them in `ignoredArgs`.
Elevator settlement echoes `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu`.

## Grade authority

`qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:397`) multiplies by
`1 - GRADE_DISCOUNTS[grade]`, where the table is the identity-checked object from
`src/farmbench/engine/grade-discounts.ts` forwarded as `GRADE_DISCOUNTS` and
`CANONICAL_GRADE_DISCOUNTS`. Unknown grades take the default 5% haircut rather than a
silent par price.

## Observed outcome

A caller floor above the quote is ignored and echoed. A caller grade label cannot upgrade
a lot because the effective grade is resolved from lot state first.
