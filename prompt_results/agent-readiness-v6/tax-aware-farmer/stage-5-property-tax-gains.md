# Stage 5 — Property tax and gains (tax-aware farmer)

**Stage verdict: Fully functional (technical).** Property tax accrual, land-sale gains and machine/structure disposal gains are all live with once-only markers and balanced ledger postings. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `propertyTaxNight` | engine Night helper | `src/farmbench/engine/finance/obligations-night.ts:450` | `applyPropertyTax` `property-tax.ts:21` | Night | obligations readout | source-verified |
| `buy_land`/`sell_land` | actions | `leasesToolEntries` | `landBasisKey`/`recordPurchaseBasis` `leases.ts:642`; `landSaleGainCents` `tax.ts:729`, `postLandSaleGain` :748 | marker-guarded | — | source-verified |
| machine/structure disposal | `sell_machine`, `sell_structure` | `machinery.ts`, `structures.ts` | `applyPendingAssetSaleGains` `tax.ts:912` reads `ASSET_SALE_MEMO_PREFIXES` (:344) and posts via `postAssetDisposalGain` with `ASSET_SALE_TAX_PREFIX` (:832) | Night `financial-lifecycle.ts:394` | no duplicate gain | source-verified |

## Complete trace

The dated TAX-04 finding that equipment/structure disposals lacked tax treatment is closed: sale ledger memos are scanned by `applyPendingAssetSaleGains`, basis is read from `programsState.funds[taxBasisKey(assetId)]`, and a capital gain is posted to `capital_gains` with a deduplicating marker. Land gains use an analogous `LAND_SALE_TAX_PREFIX` marker. Parcel and equipment disposals now both have a capital-gain seam; their basis keys differ by design (`landBasisKey` vs `taxBasisKey`), so parity is structural rather than literal.

## Findings raised in this stage

- None. TAX-04 closed.
