# Stage 4 - Filings

Use `pay_estimated_tax` and `file_tax_return`; verify day-300 window, once-per-crop-year guard,
measured income, prepayment application/refund, unsupported-deduction assessment and cash
sufficiency. Trace `postUnderpaymentPenalty` and `taxAuditNight`.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `pay_estimated_tax` (`finance-tax.ts:86`), `file_tax_return` (`:196`). |
| Reachable | Pass | Filing requires day >= 300 (`finance-tax.ts:206-216`). |
| Executed | Pass | Once-per-year guard on `taxLastFiled` and the `tax_filed:` marker (`:217-230`). |
| Effective | Pass | Prepayments applied, refunds issued, payable posted, `taxPrepaidCents` reset (`:291-362`). |
| Observable | Pass | Returns taxable income, due, prepaid, payable, refund, election, violations, ignored args (`:377-393`). |
| Settled | Pass | Balanced entries for prepayment application, refund and payment (`:291-347`); cash sufficiency checked before payment (`:326-333`). |
| Repeatable | Pass | Once per crop year. |

## Trace

- Tool/schema: `amount` for estimated tax; filing deduction aliases.
- Handler: `financeTaxToolEntries`, `financeFilingsToolEntries`.
- Engine mutation: ledger, `finance.taxPrepaidCents`, `taxLastFiled`, applications markers.
- Scheduler/Night caller: `postUnderpaymentPenalty` and `postYearEndTaxExtension`
  (`src/farmbench/engine/finance/lending-night.ts:140-141`); `taxAuditNight`
  (`src/farmbench/engine/finance-system.ts:178-183`).
- Persisted state/invariants: `tax_filed:<year>:<income>:<deductions>:<prepaid>` marker.
- Observation/alert: `UNDERPAYMENT_PENALTY`, `TAX_AUDIT`, `TAX_AUDIT_WAIVED`, `TAX_EXTENSION_FILED`
  notices.
- Ledger/NAV: taxes/cash entries.
- Source symbols: `file_tax_return` `src/farmbench/tools/registry/finance-tax.ts:196`,
  `postUnderpaymentPenalty` `src/farmbench/engine/tax.ts:737`,
  `taxAuditNight` `src/farmbench/engine/finance/tax-audit-night.ts:24`,
  `TAX_FILING_THRESHOLD_CENTS` `src/farmbench/engine/tax.ts:615`.
- Evidence class: source-verified.

## Notes

The filing handler does not settle the estimated-tax underpayment penalty; `postUnderpaymentPenalty`
does, by design - an agent that pays a balance at filing but made no estimated payments still incurs
the 5% penalty (`tax.ts:763-776`). `TAX_FILING_THRESHOLD_CENTS` gates only the automatic extension
memo (`tax.ts:650`), not the ability to file. Fully functional at source level.
