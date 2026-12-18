# Stage 4 — Filings

Persona action: prepay estimated tax, file from day 300 once per crop year from
measured income, apply prepayments / refund, assess unsupported deductions,
satisfy cash, and avoid the Night underpayment penalty and audit.

Public tools: `pay_estimated_tax` (`M/A/E`, order 23), `file_tax_return`
(`M/A/E`, order 24). Night participants: `postUnderpaymentPenalty`,
`postYearEndTaxExtension`, `taxAuditNight`.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Single entries `finance-tax.ts:44–104` and `finance-tax.ts:158–378`; correct phase/domain; no shadow registration (grep). **source-verified** |
| Reachable | PASS | Day-300 window is an in-handler gate returning `OUTSIDE_FILING_WINDOW` (`finance-tax.ts:170–180`), not a hidden availability predicate; cash gate returns `INSUFFICIENT_FUNDS` with `borrow_operating_line` (`finance-tax.ts:298–308`; `pay_estimated_tax` 63–72). **source-verified** |
| Executed | PASS | `pay_estimated_tax` posts `prepaid_taxes` debit / `cash` credit and increments `finance.taxPrepaidCents` (`finance-tax.ts:73–101`). `file_tax_return` settles pending sale gains, derives the position, posts prepayment application/refund/payable and stamps markers (`finance-tax.ts:195–375`). **source-verified**; runtime not re-probed |
| Effective | PASS (with caveats) | `stateDerivedTaxPosition` uses `measuredTaxIncomeCents` (ledger income + untaxed capital gains), prepaid-input cap, depreciation and expensing at 20% (`tax.ts:400–417`, `653–698`). Once-per-year guard via `taxLastFiled.yearIndex` and `TAX_FILED_PREFIX` (`finance-tax.ts:181–194`). Unsupported deductions assessed at back tax + 25% (`tax.ts#unsupportedDeductionAssessmentCents` 782). **source-verified** |
| Observable & recoverable | PARTIAL | `get_tax_forms` publishes `filedThisYear`, `extensionThisYear`, `yearEndComplete`, `quarterly.suggestedQuarterlyCents` (`finance-filings.ts:146–199`), and `namedDeadlines` names `pay_estimated_tax`/`file_tax_return` (`observe-alerts.ts:966–984`). **`yearEndComplete` is true for a mere extension memo** — misleading (TAX-08). **source-verified** |
| Settled & durable | PASS (if filed) | `tax_filed:<year>:<income>:<deductions>:<prepaidApplied>` and optional `capital_gains_taxed:*` / `tax_unsupported_deduction:*` markers persist (`finance-tax.ts:338–352`). `postUnderpaymentPenalty` posts `taxes`/`cash` once per year behind `tax_penalty:<year>` (`tax.ts:816–894`, called from `lending-night.ts:127`). `taxAuditNight` compares filed income to ledger income as of filing day, once per year via `finance.taxAuditedYear` (`tax-audit-night.ts:36–157`). **source-verified** |
| Repeatable & economical | FAIL (compliance gap) | There is **no** failure-to-file or failure-to-pay-estimates penalty when the agent never files: `postUnderpaymentPenalty` and `taxAuditNight` both require a filed return, and `postYearEndTaxExtension` only records a memo (`tax.ts:714–744`). Filing is optional, so the tax code is gameable by omission (TAX-08). **source-verified** |

## Complete trace

| Item | Detail | Evidence class |
|---|---|---|
| Public tool / action / schema | `pay_estimated_tax` reads `amountCents`/`amount` (safe integer > 0); `file_tax_return` reads `expensingLimitCents`, `assetCostCents`, `deductionsCents`/`deductions`, echoes `dailyPenaltyCents`/`capCents` as ignored | source-verified |
| Registration / availability | `financeTaxToolEntries` orders 23/24; phase `M/A/E`; `availableToolsForState` applies no extra gate | source-verified |
| Handler | `pay_estimated_tax` → `postLedgerEntry` + `finance.taxPrepaidCents`; `file_tax_return` → `applyPendingLandSaleGains`/`applyPendingAssetSaleGains` → `validateTaxElection` → `stateDerivedTaxPosition` → three conditional postings → markers | source-verified |
| Engine mutation | Ledger postings: `Estimated tax payment`, `Apply tax prepayments`, `Tax overpayment refund`, `Year-end tax payment`; `finance.cashCents` recomputed from ledger `cash` balance each time; `taxPrepaidCents` reset to 0 on filing | source-verified |
| Scheduler / Night caller | `postUnderpaymentPenalty` + `postYearEndTaxExtension` in `settlementSweepsNight` (`lending-night.ts:106–146`, called from `finance-system.ts:183`); `taxAuditNight` in `createFinanceSystem` before/at day 365 (`finance-system.ts:158–172`) | source-verified |
| Persisted state & invariants | `finance.taxPrepaidCents`, `taxLastFiled`, `taxAuditedYear`; `programsState.applications` markers; ledger `prepaid_taxes`, `taxes`, `taxes_payable`; invariants reconcile ledger cash and term loans (`state/invariants.ts:127`, `finance` checks) | source-verified |
| Observation | `get_tax_status`/`get_tax_forms` state-derived position; deadline wall with enabling tools; underpayment notice `UNDERPAYMENT_PENALTY`; audit notices `TAX_AUDIT`/`TAX_AUDIT_WAIVED` | source-verified |
| Ledger / NAV settlement | Prepaid taxes counted as NAV asset (`scoring.ts:812–814`); unpaid taxes in `taxes_payable` obligations (`scoring.ts:1554–1560`) | source-verified |
| Exact symbols | `finance-tax.ts#pay_estimated_tax` 47, `#file_tax_return` 160; `tax.ts#stateDerivedTaxPosition` 400, `#taxFormReadout` 653, `#postUnderpaymentPenalty` 816, `#postYearEndTaxExtension` 714, `#unsupportedDeductionAssessmentCents` 782; `tax-audit-night.ts#taxAuditNight` 19; `lending-night.ts#settlementSweepsNight` 106 | source-verified |

## Arithmetic note (source-derived)

`file_tax_return` computes `due = position.taxDueCents` with
`taxableIncome = max(0, income − prepaidInputCap − depreciation − expensing)`
and rate 2000 bps. `postUnderpaymentPenalty` recomputes `due` from the filed
marker's `income` and `deductions` (which already include prepaid cap +
depreciation + expensing) at the same rate, so the two due figures agree. The
penalty applies to `due − prepaidApplied` at 500 bps; a shortfall paid only at
filing still triggers it, while four sufficient prepayments avoid it. Filing
with insufficient cash returns the original state and posts nothing (rollback
at `finance-tax.ts:298–308`). **source-verified**; no dispatcher probe.

## Stage verdict

**Partially functional.** The filing mechanics (window, once-per-year guard,
measured income, prepayment/refund, unsupported assessment, cash rollback,
Night penalty and audit callers) are source-supported end-to-end. The stage
fails the persona's "files above threshold" expectation in the opposite
direction: filing is optional and unpenalized, and the extension memo is
advertised as year-end completion (TAX-08). Runtime success is not claimed.
