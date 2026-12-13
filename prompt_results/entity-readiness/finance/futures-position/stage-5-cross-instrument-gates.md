# Stage 5 - Cross-instrument gates

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Which gates can apply to a cash-settled futures position

The futures instrument never moves bushels and never sells a stored lot, so the lien-aware
sale gate and the physical sale outlets do not sit on its settlement path. The relevant
cross-instrument surfaces are:

1. **Lien sale guard** (`lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, `lienSaleStatusForLot`)
   - applies to consumed lots at spot, elevator, direct, livestock-product, donation and
     forced-sale disposal. Futures expiry and close are not lot sales:
     `settleExpiredFutures` moves no inventory, and `close_position` settles only margin and
     P&L. No bypass exists because there is no sale to gate. Source-verified
     (`src/farmbench/engine/lender.ts#lienSaleStatusForLot`, `market-system.ts#settleExpiredFutures`).
2. **Covenants** (`COVENANT_CHECK_DAY = 306`, thresholds 500,000c / 0.6 / 1.2 / 200,000c)
   - futures margin is a ledger asset (`margin`) counted in NAV, and futures P&L and fees flow
     through cash, so the covenant pass sees their effect on working capital, debt-to-NAV,
   current ratio and the capex cap. `checkLenderCovenants` runs in `covenantsNight`
     (`src/farmbench/engine/finance/lending-night.ts#covenantsNight`,
     `src/farmbench/engine/lender.ts#checkLenderCovenants`). No futures-specific exemption
     exists.
3. **Insurance-maintained requirement** - a futures position is not an insured asset and has
   no sale/payment outlet that requires insurance. Nothing to gate.
4. **Margin cash settlements** - `deposit_futures_margin`, `close_position` and forced
   liquidation all move cash through `postLedgerEntry`; a negative cash balance is visible to
   the overdraft/insolvency counters, so the same lender checks apply indirectly.

## Lien on margin?

Margin is an exchange collateral account, not a pledged farm asset; no lien record is written
against it and `lienSaleGuard` is not consulted. That is consistent with the instrument being
financial state. If a lender pledged the margin asset it would be a cross-domain extension the
engine does not model; noted, not a defect.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Futures settlement is not a lot sale | `#settleExpiredFutures`; `close_position` handler | source-verified |
| Lien guard covers lot-consuming outlets only | `#lienSaleStatusForLot` callers | source-verified |
| Covenant pass sees futures cash/NAV effects | `#covenantsNight`, `#checkLenderCovenants` | source-verified |
| No insurance gate applies | no insured asset or outlet on the futures path | source-verified |

## Verdict

Fully functional (gate-consistent): the instrument's cash flows are visible to the covenant
and insolvency authorities, and no sale outlet exists that could bypass the lien or insurance
gates.
