# Stage 6 — Year-end (tax-aware farmer)

**Stage verdict: Fully functional (technical).** The advertised year-end statements are on the public surface and call the canonical engine helpers; period close is once-only. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_financial_report` | read | `observeToolEntries` | `buildFinancialReport` `financial-report.ts:76` | — | P&L view | source-verified |
| `close_period` | once per crop-year | `financeTaxToolEntries` `finance-tax.ts:308` | `closePeriod` `ledger.ts:348`, `trialBalanceCents` :270, `buildBalanceSheetReport` | day-365 finance order | duplicate close refused | source-verified |
| `get_balance_sheet`, `get_cash_flow_statement` | read | `finance-tax.ts:365,384` | `buildBalanceSheetReport` `financial-report.ts:253`, `buildCashFlowReport` :268; `balanceSheetCents` :290, `cashFlowCents` :319 | — | — | source-verified |

## Complete trace

The dated TAX-03 finding is closed: all three statement tools are registered, provider-visible and call the canonical helpers. `close_period` publishes a trial balance and balance sheet in the same result, so an agent can verify the close without a separate undocumented path. `profitAndLossCents` and `cashFlowCents` remain exported engine helpers used by the report builders; no statement helper in this chain is dead.

## Findings raised in this stage

- None. TAX-03 closed.
