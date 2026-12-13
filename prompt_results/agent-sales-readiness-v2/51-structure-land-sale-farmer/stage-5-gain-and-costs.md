# Stage 5 - Gain and costs

Question: trace `parcelCapitalGainCents` and `parcelClosingCostsCents`; do they change net cash?

## What works

- `parcelClosingCostsCents(price)` = 2% of the sale price (`PARCEL_CLOSING_COST_PCT`, `src/farmbench/engine/parcel-transfers.ts:20,85-91`).
- `parcelCapitalGainCents(salePrice, costBasis)` = `max(0, salePrice - costBasis)` (`parcel-transfers.ts:93-104`).
- `sell_land` uses both: `closingCostsCents` is a `professional_fees` debit, `netCashCents = parcelSaleNetCashCents(salePrice)` is the cash basis, and `capitalGainCents` is credited to `other_income` (`src/farmbench/tools/registry/leases.ts:1155-1175,1220-1260`). The mortgage payoff is debited from `term_loan` and subtracted from cash proceeds.
- Observation uses the same helpers (`src/farmbench/engine/observe-views.ts:1417-1435`), so the pre-sale quote and the settlement agree.

## What is broken or missing

- **A below-basis sale leaves unabsorbed basis on the books with no loss posting.** `bookBasisCents = min(costBasisCents, salePriceCents)` and `capitalGainCents` floors at zero (`leases.ts:1166-1170`; `parcel-transfers.ts:94-104`). If basis > sale price, the land account is credited only by the sale price, and the difference is neither credited nor booked as a loss. See FB-51-03.
- Closing costs are posted separately from cash rather than netted, which is correct double-entry but means `netCashCents` in the response is not exactly the cash delta when a mortgage is paid off (`cashProceedsCents` is the delta). The payload exposes both names.

## Fix

See FB-51-03.
