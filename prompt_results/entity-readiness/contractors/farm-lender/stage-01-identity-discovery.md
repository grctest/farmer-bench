# Stage 1 - Identity, service ID and discovery

Verdict: **Partially functional.** The lender tools are registered once and provider-visible; the counterparty identity is catalog-named but display-only, and terms are code-driven.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Lenders catalog carries named identity (primary/secondary) | `src/farmbench/catalog/data/realism/lenders.json`; `src/farmbench/catalog/finance.ts#parseLenderCatalog` | source-verified |
| Identity is parsed with provenance and unique-id checks | `src/farmbench/catalog/finance.ts:62-91` | source-verified |
| `get_lender_status` publishes the primary lender only as readout identity | `src/farmbench/tools/registry/finance.ts:1386`, `:1467-1482` | source-verified |
| Terms are code-driven, not catalog-driven | `lenderIdentity.source: 'standalone_code_driven_lender'` (`finance.ts:1469`); all terms in `src/farmbench/engine/lender.ts` | source-verified |
| No named-provider term/gate reads the catalog identity | only caller of `namedLenderFromCatalog` is `finance.ts:1386` | source-verified |
| Each lender tool is registered exactly once | per-name grep over `src/farmbench/tools/registry*`: 1 each for `request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold`, `pay_off_lien`, `record_warehouse_receipt`, `get_lender_status`, `get_credit_status` | source-verified |
| Aliases forward to the canonical handlers | `src/farmbench/tools/registry/finance-credit.ts#creditAliasInvoke`, `:1403-1426` | source-verified |
| No placeholder registration for credit tools | 0 `placeholder: true` entries in `registry/*.ts` | source-verified |
| Catalog is available to the tool context | `src/farmbench/runner/dispatcher.ts:1459` | source-verified |

## Trace

Tool: `get_lender_status` (`financeToolEntries`, order 36) -> handler `finance.ts:1385` -> `namedLenderFromCatalog(context.catalog.lender)` + `covenantInputsFromState` + `borrowingBaseFromState` -> read-only (no mutation). Credit mutations: `request_credit` -> scheduled disbursement -> `lending-night.ts#interestAccrualNight` -> `finance.ts#settleDueCreditDisbursements` -> `issueTermLoan` -> ledger -> `scoring.ts#computeNav`.

## Notes

- The prompt premise "lenders.json is a stub with no named lender" no longer matches source. The gap is now: named identity exists but is not wired to any term, price or gate, and `lat.md/catalog.md` still claims it is null (LENDER-09).
- The stub-versus-code gap is flagged in-band by the `lenderIdentity.notice` string rather than silently treated as a complete catalog identity.
