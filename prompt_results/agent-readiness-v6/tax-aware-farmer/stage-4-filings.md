# Stage 4 - Filings (estimated payments, return, penalties)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `pay_estimated_tax`, `file_tax_return` in `financeTaxToolEntries`. |
| Reachable | pass | Filing is allowed only from `TAX_FILING_WINDOW_START_DAY` (day 300) and once per crop year (`taxLastFiled` or a `tax_filed:<year>` marker). |
| Executed | pass | Measured income/deductions are state-derived; prepayments apply; a refund posts to cash; a payable requires sufficient cash (`INSUFFICIENT_FUNDS` names `borrow_operating_line`). Unsupported deductions are assessed at back tax plus 25%. |
| Effective | pass | `postUnderpaymentPenalty` and `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` settle penalties beyond the filing handler. |
| Observable / recoverable | pass | Window rejection reports `windowStartDay`; already-filed rejection reports the year. |
| Settled / durable | pass | Prepayment application/refund/payment post once with balancing accounts. |
| Repeatable / economical | pass | Next crop year reopens the window. |

## Trace

- Tools: `pay_estimated_tax`, `file_tax_return`.
- Engine: `stateDerivedTaxPosition`, `estimatedTaxDue`, `underpaymentPenalty`, `postUnderpaymentPenalty`, `taxAuditNight`, `TAX_FILING_THRESHOLD_CENTS`.
- Night caller: finance system tax audit.
- Persisted state: prepaid taxes, filing markers.
- Observation/alert: forms and notices.
- Ledger/NAV: taxes/cash/prepaid_taxes postings.
- Exact symbols as above.

## Notes

No defect found.
