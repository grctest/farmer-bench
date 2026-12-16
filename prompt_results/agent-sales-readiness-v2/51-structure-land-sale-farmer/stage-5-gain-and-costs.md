# Stage 5 - Gain and costs

- Status: **works**, with a Medium loss-basis gap.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` (91), `#parcelClosingCostsCents` (83), `#parcelSaleNetCashCents` (146), `#parcelCostBasisCents` (110), `src/farmbench/tools/registry/leases.ts` ledger block (1170-1246).

## What works

- `parcelCapitalGainCents` = `max(0, salePrice - costBasis)` and `parcelClosingCostsCents` = 2% of price; both have live callers in `sell_land` (`leases.ts:1170-1175`) and closing costs also in the auction bid path (`land-auctions.ts:576`).
- Net cash is `salePrice - closingCosts`, and the ledger balances: cash (net - payoff) + professional_fees (closing) + term_loan (payoff) on the debit side equals land credit (`min(basis, price)`) + capital gain on the credit side.
- Caller input cannot set either figure.

## What is broken

`parcelCapitalGainCents` floors the gain at zero, and `sell_land` credits `land` only `min(costBasis, salePrice)`. When the sale price is below basis, the unrecovered basis stays on the `land` account (a phantom asset) and no disposal loss is posted. The balance sheet and the income statement therefore omit a real economic loss.

## Fix

Allow a negative gain and post the shortfall to `losses` (debit) while crediting `land` by the full cost basis, e.g. `land credit = costBasis`, `other_income credit = max(0, gain)`, `losses debit = max(0, -gain)`.
