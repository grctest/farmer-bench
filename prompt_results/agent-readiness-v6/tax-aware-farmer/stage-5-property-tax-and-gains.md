# Stage 5 — Property tax and gains

Persona action: accrue and pay property tax on owned acres; realize land gains;
check whether machine/structure disposals get parity tax treatment.

Public tools/Night: `propertyTaxNight` (Night, no public tool), `applyPropertyTax`,
`buy_land`/`sell_land` (`M/A/E`), `sell_machine`/`sell_structure` (`M/A/E`),
`tax.ts#landSaleGainCents`, `#postLandSaleGain`, `#applyPendingAssetSaleGains`,
`parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS (land) / N/A (Night) | `buy_land`/`sell_land` are single M/A/E entries (`leases.ts:770, 1044`); `sell_machine`/`sell_structure` single entries; `propertyTaxNight` is an internal Night pass, **not** a public tool — correctly so, since it is automatic. **source-verified** |
| Reachable | PASS | Land sale blocked only while a live annual crop occupies the parcel (`leases.ts:1049` description); lien guard returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (`lat.md/land-water.md:15`). No hidden gate for property tax. **source-verified** |
| Executed | PASS (land/property) / FAIL (structure) | `propertyTaxNight` → `applyPropertyTax` accrues on day 1 and pays installments on days 31/214 (`obligations-night.ts:599`, `property-tax.ts:23–163`). `sell_land` posts `Sell land <parcel> (gain …c)` with `other_income` credit (`leases.ts:1196–1237`). `applyPendingLandSaleGains` / `postLandSaleGain` reclassify to `capital_gains` behind a once marker (`tax.ts:1108–1224, 1408–1455`). `applyPendingAssetSaleGains` exists for equipment/structure but finds no structure basis (TAX-07). **source-verified** |
| Effective | PARTIAL | Land closing costs 2% (`parcelClosingCostsCents` `parcel-transfers.ts:83`); gain floored at zero (`parcelCapitalGainCents` 91; `landSaleGainCents` `tax.ts:998`); long-term holding gate 365 days (`tax.ts:943, 1047–1058`). Machine gain is reclassified only if a basis key matches the sale memo; structure gain never is (TAX-07, TAX-09). **source-verified** |
| Observable & recoverable | PASS (land) | `get_upcoming_obligations` publishes both property-tax installments with amounts (`obligations-night.ts:254–283`); `applyPropertyTax` returns `liabilityCents` on every branch (`property-tax.ts:88–94, 156–162`); basis-missing notices named (`tax.ts:1382–1389, 1437–1444`). **source-verified** |
| Settled & durable | PARTIAL | Land gain once marker `land_sale_tax:<postingId>` and `capital_gains_taxed:<year>:<cents>` prevent double taxation (`tax.ts:1128–1130, 342–345`); `capital_gains` ledger account and funds bucket reconcile (`tax.ts:961–995`). Machine/structure markers can be set on BASIS_MISSING before the Night re-records basis, permanently leaving the gain ordinary (TAX-09). **source-verified** |
| Repeatable & economical | NOT VERIFIABLE | No runtime season or second-year probe; source-derived parity gaps only. **source-verified / not verifiable** |

## Complete trace

| Item | Detail | Evidence class |
|---|---|---|
| Public tool / action / schema | `sell_land` reads `parcelId`, ignores `salePriceCents`/`costBasisCents`; `sell_machine` reads `machineId`; `sell_structure` reads `structureId` and ignores price/transport keys | source-verified |
| Registration / availability | `leases.ts` land entries; `machinery.ts:1460`; `structures.ts:191`; `propertyTaxNight` internal | source-verified |
| Handler → engine mutation | `applyPropertyTax` posts `taxes`/`taxes_payable` on day 1, then `taxes_payable`/`cash` on installments; `sell_land` posts `land` credit + `cash` debit + `other_income` gain credit; `postLandSaleGain` posts `other_income` debit / `capital_gains` credit and updates funds | source-verified |
| Scheduler / Night caller | `propertyTaxNight` in `createFinanceSystem` (`finance-system.ts:179`); `postTaxDepreciationNight` → `applyPendingAssetSaleGains` → `applyPendingLandSaleGains` in `advanceFinancialLifecycles` (`financial-lifecycle.ts:394–396`), again in `file_tax_return` (`finance-tax.ts:197–200`) | source-verified |
| Persisted state & invariants | `finance.propertyTaxAccrualYearIndex`, `propertyTaxAccruedCents`, `propertyTaxInstallmentsPaid`; `programsState.funds['land_basis:<parcel>']`, `tax_basis:<id>`, `capital_gains`; `programsState.applications` once markers; ledger accounts `taxes_payable`, `capital_gains`, `other_income`, `land` | source-verified |
| Observation | property-tax payable wall rows `property-tax-1/2`; `CAPITAL_GAIN_RECORDED` / `BASIS_MISSING` notices; `landSaleGainCents` read-only what-if | source-verified |
| Ledger / NAV settlement | `taxes_payable` inside obligations (`scoring.ts:836–837, 1560`); land value in NAV `land` bucket (`scoring.ts:810`); capital gains reclassification does not double-count income (`tax.ts:961–995`) | source-verified |
| Exact symbols | `property-tax.ts#applyPropertyTax` 23; `obligations-night.ts#propertyTaxNight` 599; `parcel-transfers.ts#parcelClosingCostsCents` 83 / `#parcelCapitalGainCents` 91; `tax.ts#landSaleGainCents` 998 / `#postLandSaleGain` 1108 / `#applyPendingAssetSaleGains` 1359 / `#applyPendingLandSaleGains` 1408 / `#longTermCapitalGainHoldingDays` 943 | source-verified |

## Stage verdict

**Partially functional.** Property tax and land-sale gain are live, state-derived,
once-guarded and observable. Equipment/structure disposals are **not** at parity:
the `Structure purchase` producer is missing (TAX-07) and the equipment sale
memo/basis id mismatch makes gain treatment depend on Night timing (TAX-09).
Runtime behavior was not re-probed.
