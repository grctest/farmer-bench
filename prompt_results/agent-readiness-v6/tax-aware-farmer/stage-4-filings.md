# Stage 4 — Filings (tax-aware farmer)

**Stage verdict: Partially functional.** Filing windows, once-per-year guards, measured income, prepayment/refund application and supported-deduction assessment are live. The Night audit still checks only an income ratio, not deductions or basis. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `pay_estimated_tax` | positive safe-integer amount | `financeTaxToolEntries` `finance-tax.ts:78`, order 23 | debit cash, credit `prepaid_taxes`, accumulate `finance.taxPrepaidCents` | Night sweeps | `INSUFFICIENT_CASH` | source-verified |
| `file_tax_return` | election keys ignored | `finance-tax.ts:136`, order 24 | day >= `TAX_FILING_WINDOW_START_DAY`=300, once per year via `TAX_FILED_PREFIX`, state-derived position, prepayment application/refund | `postUnderpaymentPenalty` `tax.ts:613`; `taxAuditNight` `finance/tax-audit-night.ts:19` | violation codes | source-verified |
| `postFilingLandSaleGains` | engine helper | earlier in `finance-tax.ts` | land gains posted before filing | marker-guarded no-op on re-file | — | source-verified |

## Complete trace

`TAX_FILING_THRESHOLD_CENTS` = 500,000 and `TAX_FILING_WINDOW_START_DAY` = 300 (`tax.ts:491,494`). `validateTaxElection` computes `unsupportedDeductionsCents`, and the filing handler assesses back tax at 25% on unsupported deductions. `postUnderpaymentPenalty` is a separate engine seam, so a filing does not itself settle every penalty. TAX-02: `taxAuditNight` (`:55-60`) still triggers only when `filed.incomeCents < measuredCents * 0.7` and measured income >= 500,000; it does not re-check the deduction or basis figures that `file_tax_return` assessed, so a return with inflated deductions but honest income can pass the Night audit.

## Findings raised in this stage

- **TAX-02 (Medium):** Night audit ignores deductions/basis that the filing handler validates.
