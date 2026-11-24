# Stage 3 — Capital timing (v4)

**Partial.** Machine/structure purchases still create no depreciable basis record: `taxBasisKey` has no caller (`scripts/unused-exports-baseline.json:184`), and `CHART_OF_ACCOUNTS` (`engine/ledger.ts:55-108`) has no depreciation or accumulated-depreciation account, nor does `advanceFinancialLifecycles` run a depreciation pass. Depreciation is nonetheless computed in the tax position from whatever basis is present (`engine/tax.ts:93-108`) and published by `get_tax_forms` (`tools/registry/finance-filings.ts:132-171`).

**Fixed (TAX-9 partial).** `sell_land` uses engine price and recorded parcel basis and ignores caller values (`tools/registry/leases.ts:320,427-500`). **Fix:** record basis at purchase, add accounts and a Night pass, and post sale gain/loss against net book value. Source-verified, runtime not re-probed.
