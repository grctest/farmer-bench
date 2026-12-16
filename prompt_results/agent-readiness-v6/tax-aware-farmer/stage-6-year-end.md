# Stage 6 - Year-end (financial report, period close, statements)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_financial_report` plus `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered. |
| Reachable | pass | Period close is once per crop year (`period_closed:<year>` marker). |
| Executed | pass | `src/farmbench/engine/ledger.ts#closePeriod` closes income/expense into retained earnings; `#trialBalanceCents`, `#profitAndLossCents`, `#balanceSheetCents`, `#cashFlowCents` are consumed by `src/farmbench/engine/financial-report.ts#buildFinancialReport`, `#buildBalanceSheetReport` and `#buildCashFlowReport`. |
| Effective | pass | The public report reads the same ledger the close writes; a closed ledger rejects further postings. |
| Observable / recoverable | pass | Close emits `NOTICE-PERIOD-CLOSED-<year>`; unknown args are echoed as ignored.
| Settled / durable | pass | Close persists a marker and a notice; trial balance reconciles. |
| Repeatable / economical | pass | Next year closes anew. |

## Trace

- Tools: `get_financial_report`, `close_period`, `get_balance_sheet`, `get_cash_flow_statement`.
- Engine: `closePeriod`, `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents`, `financial-report.ts` builders.
- Night caller: day-365 finance order.
- Persisted state: retained earnings, period-closed marker.
- Observation/alert: period-closed notice.
- Ledger/NAV: closing entries.
- Exact symbols as above.

## Notes

No defect found; resolved TAX-03 is confirmed at current symbols.
