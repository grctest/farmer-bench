# Stage 4 — Filings (tax-aware)

**Stage verdict:** Partially functional.

**Scope:** `pay_estimated_tax`, `file_tax_return`; day-300 window, once-per-crop-year guard, measured income, prepayment application/refund, unsupported-deduction assessment, cash sufficiency; `postUnderpaymentPenalty` and `taxAuditNight`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/finance-tax.ts` (`file_tax_return`), `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`pay_estimated_tax`) | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Deduction aliases reported as unsupported. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Window/guard in handler. |
| Handler | `src/farmbench/tools/registry/finance-tax.ts` (131–294) | source-verified | Window at 135–145, `ALREADY_FILED` 146–159. |
| Engine mutation | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (190), `#postUnderpaymentPenalty`, `#underpaymentPenalty`, `#validateTaxElection` (131) | source-verified | Position-derived due/refund/penalty. |
| Scheduler / Night caller | `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight`, `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight` | source-verified | Night audit/penalty. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | `taxLastFiled` marker bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified | Filing deadline names enabling tool. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Balanced tax postings. |

## Positive path

`file_tax_return` rejects before `TAX_FILING_WINDOW_START_DAY` (`OUTSIDE_FILING_WINDOW`), rejects a second same-year filing (`ALREADY_FILED`), computes `due`/`payable`/`refund` from `stateDerivedTaxPosition` and prepayments, and assesses unsupported claimed deductions via `unsupportedDeductionAssessmentCents` (finance-tax.ts:135–188). Insufficient cash returns `INSUFFICIENT_FUNDS` before posting.

## Negative / guard path

`taxAuditNight` still flags only `filed.incomeCents < measuredCents * 0.7` (`tax-audit-night.ts:55`); it does not validate claimed deductions or basis, so a filing that understates deductions outside the filing tool's own assessment may escape the Night audit.

## Findings

- TAX-02 (Medium): Night audit checks gross income only — [findings-and-fixes.md](findings-and-fixes.md).
