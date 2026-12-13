# Stage 5 - Cross-instrument gates

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Lien gate on delivery

`settleDueForwardContracts` calls `lienSaleGuard(next.programsState?.applications ?? [], lot.id)`
before delivering each lot (`src/farmbench/engine/lender.ts#lienSaleGuard`). A blocked lot is
skipped, counted as `lienBlockedQuantity`, and the shortfall notice names `pay_off_lien` as
the enabling tool. The same guard backs `SALE_REQUIRES_LIEN_RELEASE` and the shared
`lienSaleStatusForLot` query used by spot, elevator, direct, livestock-product, donation and
forced-sale outlets - so the forward delivery cannot bypass the pledge state that those
outlets enforce.

## Covenants

`COVENANT_CHECK_DAY = 306` with thresholds 500,000 cents working capital, 0.6 debt-to-NAV,
1.2 current ratio and a 200,000-cent capex cap are evaluated by
`checkLenderCovenants` in `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts#covenantsNight`,
`src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS`). Forward-contract cash flows (delivery
proceeds, deferred receivables, penalties, fees) all land in ledger accounts that feed NAV and
working capital, so they are visible to the covenant pass. No forward-specific exemption
exists.

## Insurance

The forward contract is not an insured asset and its settlement is not an insurance outlet;
no insurance-maintained requirement applies. Crop insurance claims are separate instruments.

## Deferred-pay receivable

The receivable is a ledger asset (`receivables`) counted in NAV at par (`scoring.ts`), so a
deferred payment is not hidden from the covenant or scoring views.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Delivery enforces the lien guard | `settleDueForwardContracts`; `lender.ts#lienSaleGuard` | source-verified |
| Covenant pass sees the cash/receivable effects | `finance/lending-night.ts#covenantsNight` | source-verified |
| No insurance gate applies | no insured asset/outlet on the path | source-verified |

## Verdict

Fully functional (gate-consistent): every relevant outlet enforces the same lien authority
and the covenant/NAV views consume the contract's persisted cash and receivables.
