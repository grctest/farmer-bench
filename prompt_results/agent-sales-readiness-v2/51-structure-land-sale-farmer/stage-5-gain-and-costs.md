# Stage 5 - Gain and costs

- **Status: partial.** Both helpers have live settlement callers and closing costs really move net cash. The capital-gain figure reaches income (and later tax), not cash, and a loss sale silently leaves unrecovered basis on the land account.
- Evidence: **source** + **probe** (`--seed 1`).

## Symbols and paths

- `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` (:83-88), `#parcelCapitalGainCents` (:91-102, `max(0, sale - basis)`), `#parcelCostBasisCents` (:110-133), `#parcelSaleQuoteCents` (:135-144), `#parcelSaleNetCashCents` (:146-151), `#PARCEL_CLOSING_COST_PCT` = 2 (:11).
- Live callers: `src/farmbench/tools/registry/leases.ts#sell_land` (:1166-1171), `#buy_land` (:848), `src/farmbench/tools/registry/land-auctions.ts` (:576, :589), `src/farmbench/engine/observe-views.ts` (:1547, :1861-1877).
- Tax hand-off: `src/farmbench/engine/tax.ts#postLandSaleGain` (:1108-1201), `#applyPendingLandSaleGains` (:1408-1454), `#landSaleGainCents` (:998-1009), called from `financial-lifecycle.ts` (:395-396) and `finance-tax.ts` (:197-198).

## What works (probe)

- Closing costs change net cash: quote 6,426,000, closing 128,520, `netCashCents` 6,297,480; cash debited 6,297,480 and `professional_fees` debited 128,520.
- Gain changes income, not cash: with the parcel marked at 8,000,000, probe returned sale 8,000,000, basis 6,426,000, `capitalGainCents` 1,574,000, closing 160,000, `netCashCents` 7,840,000. Cash delta was exactly 7,840,000 and `other_income` held 1,574,000 (later reclassified to `capital_gains` by `applyPendingLandSaleGains`). The gain is part of the 8,000,000 proceeds, not an extra cash credit.
- The tax path is live: `untaxedCapitalGainsCents` feeds taxable income (tax.ts:164) and the sale posting is re-derived from the persisted memo/basis, not from the caller's `capitalGainCents` label.

## What is broken

1. **A loss sale keeps the basis on the books.** `parcelCapitalGainCents` floors at zero by design, and `sell_land` credits `land` with only `bookBasisCents = min(costBasis, salePrice)` (:1172, :1227-1231) and posts no loss. Probe: bought parcel basis 6,426,000; forced sale quote 3,000,000; result gain 0, closing 60,000, net 2,940,000; after the sale the parcel is gone but the `land` account still holds 3,426,000. The balance sheet overstates land and equity and no disposal loss reaches the income statement.
2. **The ticket reports only a non-negative gain.** A loss sale publishes `capitalGainCents: 0` with no `lossCents`, so the agent cannot reconcile the 3,426,000 basis difference from the response.
3. **Observation and settlement quotes disagree after year 0.** `sell_land` applies `revaluedLandQuoteCents` to the quote (:1137-1142); the parcel slice in `buildSalesObservationSlices` publishes `parcelSaleQuoteCents` without revaluation (observe-views.ts:1867). In year 0 they match; in later years the displayed quote is 3%/year below the settlement quote.
4. **The closing-cost account is an expense, not a reduction of the sale.** That is consistent double entry, but it means NAV profit on the sale is `gain - closing`, and the ticket's `netCashCents` is the only line that reflects it; no `profitCents` field exists.

## Fix

- Keep the tax floor in `parcelCapitalGainCents` (or split it into `taxableCapitalGainCents`), but in `sell_land` credit `land` by the full recorded basis and post the negative difference to `losses`; report signed `gainCents`/`lossCents` on the ticket.
- Reuse one quote helper (`revaluedLandQuoteCents` over `parcelSaleQuoteCents`) in both `sell_land` and the observation parcel slice.
- Add a `profitCents` (gain minus closing) reconciliation line so the agent can tie the ticket to the cash delta.
