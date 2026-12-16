# Stage 5 - Property tax and gains

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Property tax is a Night obligation; land gains post on sale; `buy_land`/`sell_land` registered. |
| Reachable | pass | Requires owned parcels/machines. |
| Executed | pass | `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight` is called by `src/farmbench/engine/finance-system.ts:179`; `landSaleGainCents`/`postLandSaleGain` (`tax.ts:942`, `:1052`) settle land gains; `applyPendingAssetSaleGains` settles machine/structure gains. |
| Effective | pass | Two property-tax installments per the compliance table; gains use persisted basis. |
| Observable / recoverable | pass | Obligations are published in `get_upcoming_obligations`; unpaid installments carry penalties. |
| Settled / durable | pass | Once-per-year markers; cash postings balance. |
| Repeatable / economical | pass | Annual cycle. |

## Trace

- Tools: `buy_land`, `sell_land`, `sell_machine`, `sell_structure`.
- Engine: `propertyTaxNight`, `applyPropertyTax`, `landSaleGainCents`, `postLandSaleGain`, `applyPendingAssetSaleGains`, `parcelCapitalGainCents`.
- Night caller: `createFinanceSystem`.
- Persisted state: parcel basis, property-tax installments.
- Observation/alert: obligation notices.
- Ledger/NAV: property_tax and capital-gain postings.
- Exact symbols as above.

## Notes

No defect found; machine/structure and land disposals both carry basis treatment now.
