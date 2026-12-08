# Stage 5 - Property tax and gains

Trace `propertyTaxNight`, land buys/sells, `landSaleGainCents` and `postLandSaleGain`; check whether
`sell_machine`/`sell_structure` get tax-basis or capital-gain treatment.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `buy_land`/`sell_land`, `sell_machine`, `sell_structure`; property tax at Night. |
| Reachable | Pass | Parcel cash/LTV gates in `parcel-transfers.ts`. |
| Executed | Pass | `propertyTaxNight` (`src/farmbench/engine/finance/obligations-night.ts:517`) -> `applyPropertyTax` (`src/farmbench/engine/property-tax.ts:23`); `applyPendingAssetSaleGains`/`applyPendingLandSaleGains` in `financial-lifecycle.ts:394-395`. |
| Effective | Partial | Property tax accrues day 1 and installments post day 31/214 (`property-tax.ts:37-83`); sale gains post to `capital_gains` (`tax.ts:890-971, 977-1083`) but never enter a tax-due computation (TX-51-C); installment posts even with a shortfall (TX-51-B). |
| Observable | Pass | `PROPERTY_TAX_ACCRUED`/`PROPERTY_TAX_INSTALLMENT_DUE`/`CAPITAL_GAIN_RECORDED` notices. |
| Settled | Partial | Balanced entries, but cash can go negative on a shortfall. |
| Repeatable | Pass | Once-per-year accrual marker (`propertyTaxAccrualYearIndex`). |

## Trace

- Tool/schema: parcel and machinery sale tools.
- Handler: `applyPropertyTax`, `postLandSaleGain`, `applyPendingAssetSaleGains`.
- Engine mutation: `taxes_payable`, cash, `capital_gains`, `land_basis:`/`tax_basis:` funds.
- Scheduler/Night caller: `propertyTaxNight` (`finance-system.ts:191`), gain passes
  (`financial-lifecycle.ts:394-395`).
- Persisted state/invariants: `propertyTaxAccrualYearIndex`, `propertyTaxInstallmentsPaid`,
  applications markers.
- Observation/alert: property-tax and capital-gain notices.
- Ledger/NAV: taxes/taxes_payable/cash; other_income/capital_gains.
- Source symbols: `propertyTaxLiabilityCents` `src/farmbench/engine/tax.ts:674`,
  `landSaleGainCents` `src/farmbench/engine/tax.ts:871`,
  `postLandSaleGain` `src/farmbench/engine/tax.ts:890`,
  `parcelClosingCostsCents` `src/farmbench/engine/parcel-transfers.ts`,
  `parcelCapitalGainCents` `src/farmbench/engine/parcel-transfers.ts`.
- Evidence class: source-verified.

## Findings

- **TX-51-B (Medium)** - installment posts against cash regardless of shortfall.
- **TX-51-C (Medium -> High)** - capital gains recorded but never taxed. Re-graded in the enhancement pass: the gain is reclassified out of taxable `other_income` into the untaxed `capital_gains` bucket, so the defect is an economically exploitable tax shield, not just an inert record.
- **TX-51-F (Low)** - asset-sale gains are skipped when no basis was recorded. Enhancement note: because a skipped reclassification leaves the gain in taxable ordinary income, the tax consequence is the inverse of the original wording; the residual defect is the silent skip without a notice.
