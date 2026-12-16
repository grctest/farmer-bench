# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | asset resale, dependent crop/livestock sales, energy contracts |
| Engine | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`; `machinery.ts#resaleValueAtCondition`; sale gates for dependent output; `lender.ts#lienSaleGuard`; `powerExportLienBlock`. |
| Buyer refusal | lien/condition gates; failed asset devalues |
| Caller labels | ignored |
| Ledger/NAV | one settlement |
| Exact source symbol | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` |
| Evidence class | source-verified |

**Verdict: PASS.**
