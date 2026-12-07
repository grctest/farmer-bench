# Stage 6 - Year-end

Use `get_financial_report` for its P&L view, then trace `closePeriod`, `trialBalanceCents`,
`profitAndLossCents`, `balanceSheetCents`, `cashFlowCents`; verify actual callers and the day-365
finance order.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `get_financial_report` (`observe.ts:634`), `close_period` (`finance-tax.ts:401`), `get_balance_sheet` (`:459`), `get_cash_flow_statement` (`:478`). |
| Reachable | Pass | Finance phase tools. |
| Executed | Pass | `closePeriod` (`ledger.ts:502`) called (`finance-tax.ts:419`); `trialBalanceCents` (`ledger.ts:424`), `balanceSheetCents` (`ledger.ts:444`), `cashFlowCents` (`ledger.ts:473`) all have callers (`finance-tax.ts:449-499`, `financial-report.ts:253-273`). |
| Effective | Pass | Period close moves income/expense to retained earnings and publishes a trial balance (`finance-tax.ts:419-451`). |
| Observable | Pass | Returns trial balance and balance sheet (`:446-451`). |
| Settled | Pass | Once-per-year marker `period_closed:<year>`; `ALREADY_CLOSED` on repeat (`:412-418`). |
| Repeatable | Pass | Guarded. |

## Trace

- Tool/schema: `close_period`, `get_balance_sheet`, `get_cash_flow_statement`, `get_financial_report`.
- Handler: `financeTaxToolEntries`.
- Engine mutation: ledger closed then re-opened postable (`finance-tax.ts:424`).
- Scheduler/Night caller: day-365 finance order via `advanceFinancialLifecycles`.
- Persisted state/invariants: `period_closed:` marker.
- Observation/alert: `PERIOD_CLOSED` notice.
- Ledger/NAV: closed ledger feeds NAV/retained earnings.
- Source symbols: `closePeriod` `src/farmbench/engine/ledger.ts:502`,
  `profitAndLossCents` `src/farmbench/engine/ledger.ts:410`.
- Evidence class: source-verified.

## Notes

TAX-03 is resolved: `close_period`, `get_balance_sheet` and `get_cash_flow_statement` are
registered with engine callers (the prompt's earlier claim that they were not exposed is stale).
Fully functional at source level.
