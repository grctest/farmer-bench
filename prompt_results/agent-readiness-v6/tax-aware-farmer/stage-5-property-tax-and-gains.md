# Stage 5 — Property tax and gains

Persona action: accrue property tax on owned land, meet the two installments, and
distinguish land disposals (capital-gain path) from equipment/structure disposals.

## Evidence matrix

| Gate | Tool / action | Schema (provider) | Availability | Handler | Engine mutation | Night caller | Persisted truth | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | (no tool — automatic) | — | owned acres; day 1 of a crop year | — | `applyPropertyTax` accrues `acres × 3 700 c/acre/yr` (calibrated ag assessment midpoint) as `taxes` debit / `taxes_payable` credit, sets `propertyTaxAccrualYearIndex`, `propertyTaxAccruedCents`, `propertyTaxInstallmentsPaid = 0` | `propertyTaxNight` (`obligations-night.ts:599`) | `finance.propertyTax*` | `get_upcoming_obligations` (`property-tax-1` day 31, `property-tax-2` day 214); `property_tax` block in tax view (`observe-views.ts:8535`) | `taxes` + `taxes_payable` | `applyPropertyTax` (`property-tax.ts:24`) | source-verified |
| Exposed | (automatic installments) | — | `installmentsPaid = 0` and day ≥ 31 (1st) / `= 1` and day ≥ 214 (2nd) | — | `postOnceKeyedLedgerEntry` key `settlement:property-tax:<year>:<n>`: `taxes_payable` debit; `cash` credit for covered part; `accounts_payable` credit for any shortfall; increments `propertyTaxInstallmentsPaid` | `propertyTaxNight` | ledger + counter | `PROPERTY_TAX_ACCRUED` / `INSTALLMENT_DUE` notices, `paymentFailureCandidate` set; **no enabling tool mapping** | cash / payable | `applyPropertyTax` | source-verified |
| Exposed | `buy_land` | parcel quote args | phase `M/A/E`; down payment cash | `leases.ts:1059` | land debit / cash + mortgage credit; `recordPurchaseBasis(landBasisKey(id), totalCents)` | `applyPendingLandSaleGains` | `funds['tax_basis:land_basis:<id>']` | receipt | land NAV | `buy_land` | source-verified |
| Exposed | `sell_land` | parcel selector | phase `M/A/E`; parcel owned | `leases.ts:1337` | `parcelCapitalGainCents` computes gain; posting `Sell land <id> (gain <g>c)`; `other_income` credit for gain | `applyPendingLandSaleGains` -> `postLandSaleGain` | basis key, `capital_gains_taxed`, `land_sale_tax:<postingId>` | `CAPITAL_GAIN_RECORDED` notice | gain reclassified `other_income` -> `capital_gains` if ≥365 days; else stays ordinary | `postLandSaleGain` (`tax.ts:1078`) | source-verified |
| Exposed | `sell_machine` | machine selector | phase `M/A/E` | `machinery.ts` | `Equipment sale <equipmentId ?? machineId>` | `applyPendingAssetSaleGains` (`tax.ts:1359`) | `asset_sale_tax:<postingId>` | `BASIS_MISSING` | gain stays `other_income` | `applyPendingAssetSaleGains` | source-verified |
| Exposed | `sell_structure` | structure selector | phase `M/A/E` | `structures.ts` | `Structure sale <structureId>` | `applyPendingAssetSaleGains` | `asset_sale_tax:<postingId>` | `BASIS_MISSING` | gain stays `other_income` | `applyPendingAssetSaleGains` | source-verified |
| Effective | tax treatment parity | — | — | — | **Land works; machine/structure do not.** Land basis is keyed by parcel id and the sale memo carries the parcel id. Machine basis is keyed by `machineId` but the sale memo uses `equipmentId ?? machineId` (catalog id): lookup misses. Structure basis is never recorded (build memo is `Build structure <id>`, not `Structure purchase <id>`). `LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS = 365` means a same-season flip gets 0 gain even on land. | — | — | — | — | — | `applyPendingAssetSaleGains`, `postLandSaleGain`, `recordPurchaseBasesFromLedger` | source-verified |
| Observable | property-tax visibility | — | — | — | `get_upcoming_obligations` lists both installments with due day and amount; `get_tax_status` does not include the property-tax block (only `get_observe`/tax view does) | — | — | installment items, notices | — | `upcomingObligationItems` | source-verified |
| Settled | cash/payable | — | — | — | shortfall is carried as `accounts_payable` (never drives cash negative); NAV obligations include `taxes_payable` (`scoring.ts:1677`) and `accounts_payable` | — | — | — | — | `applyPropertyTax`, `outstandingObligationsCents` | source-verified |
| Repeatable | next year | — | — | — | day-1 condition checks `propertyTaxAccrualYearIndex !== yearIndex`, resets installments; old `taxes_payable` balance must have been paid or carried as payable | — | — | — | — | `applyPropertyTax` | source-verified |

## Trace notes

- `applyPropertyTax` is called from `propertyTaxNight`, which runs in `createFinanceSystem`
  after `machineryLeaseNight` and before `settlementSweepsNight`; it is a strict
  no-op when no owned acres exist.
- `parcelClosingCostsCents` and `parcelCapitalGainCents` are live callers in
  `leases.ts` (`buy_land`/`sell_land`) — the closing costs are added to the parcel
  basis for `buy_land`, and both land and sale price are reported.
- `postLandSaleGain` is fed by `applyPendingLandSaleGains` (Night), which derives
  `parcelId` from the memo and the basis from the persisted `tax_basis:land_basis:`
  key; it does not trust caller labels and it refuses to reclassify without a persisted
  sale posting.
- `sell_machine`/`sell_structure` capital-gain parity is broken (TAX-AF-04). Even if a
  note in the prompt says TAX-04 ("applyPendingAssetSaleGains posts machine/structure
  and land gains") was resolved, the live key/source mismatch leaves machinery and
  structure gains in ordinary income (the code is reachable and writes a
  `BASIS_MISSING` notice, which is itself the observable symptom).
- Property-tax notices have no enabling-tool mapping (`PROPERTY_TAX_ACCRUED`,
  `PROPERTY_TAX_INSTALLMENT_DUE` are absent from `noticeEnablingTool`), so a notice
  cannot tell the agent that the next action is a cash/loan decision (TAX-AF-07). The
  installments themselves are listed in `get_upcoming_obligations`.

## Stage verdict

**Partially functional.** Property tax accrual, installments and land capital-gain
reclassification are live and state-derived; machine and structure disposals have no
working capital-gain path, and the property-tax notices carry no enabling tool.

## Post-remediation status (2026-12-31)

TAX-AF-04 (machine/structure disposal basis and memo parity), TAX-AF-07
(`PROPERTY_TAX_ACCRUED` / `PROPERTY_TAX_INSTALLMENT_DUE` enabling tools) and TAX-AF-10
(structure basis recording) are implemented and verified. Stage verdict now:
**Fully functional (technical)**.
