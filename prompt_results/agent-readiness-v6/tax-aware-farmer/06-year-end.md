# Stage 6 - Year-end

Persona reconciles the period close and statements with the return. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `get_financial_report` | `src/farmbench/tools/registry/finance-filings.ts` / `finance.ts` (`buildFinancialReport`) | advertised P&L view |
| `close_period` | `finance-tax.ts:377-434` -> `src/farmbench/engine/ledger.ts#closePeriod` (`554-601`) | closes income/expense into retained earnings |
| `get_balance_sheet` | `finance-tax.ts:435-468` -> `buildBalanceSheetReport`, `trialBalanceCents` | live |
| `get_cash_flow_statement` | `finance-tax.ts:469-499` -> `buildCashFlowReport`, `buildFinancialReport` | live |
| Statements | `src/farmbench/engine/financial-report.ts#buildFinancialReport`, `#buildBalanceSheetReport`, `#buildCashFlowReport` | - |
| Year-end extension | `tax.ts#postYearEndTaxExtension` (`649-686`), Night caller `lending-night.ts:131` | day 365 |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | close, balance sheet, cash flow are registered tools | pass (TAX-03 resolved) | `finance-tax.ts:377-499` | source-verified |
| Ledger helpers | `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents` have live callers | pass for trial balance, balance sheet and cash flow; `profitAndLossCents` is exercised through the reports | `ledger.ts`; `financial-report.ts` | source-verified |
| Once per year | close guarded by marker and ledger flag | pass | `finance-tax.ts:391-397` | source-verified |
| Postable after close | ledger flag reset so later postings still work | pass | `403` | source-verified |
| Tax interaction | closing preserves the income the return measures | **fail** - the close zeroes the income accounts that `ordinaryTaxIncomeCents` and `taxableIncomeIncludingPatronageCents` read, so a return filed afterwards sees zero income (TAX-06) | `ledger.ts:561-579`; `tax.ts:96-124` | source-verified |
| Extension memo | fires on day 365 with income above the threshold when unfiled | pass as written, but a pre-closed year has no measured income so the memo never fires (same root as TAX-06) | `tax.ts:649-686` | source-verified |
| Observable | report, trial balance, closed periods disclosed | pass | `finance-tax.ts:450-463` | source-verified |

## Trace

1. `close_period` refuses a second close (marker or `ledger.closed`), calls `closePeriod`, which debits income and credits expense accounts to zero into `retained_earnings`, resets `closed` to false so the ledger stays postable, and appends `period_closed:<year>`.
2. The return's income authority reads the same income accounts - after the close they are zero.
3. `get_balance_sheet` returns the reconciliation, trial balance and persisted close records; `get_cash_flow_statement` returns cash movements plus the year-to-date P&L report.
4. On day 365 `postYearEndTaxExtension` records an extension memo when no return was filed and measured income clears the threshold.

## Notes

- Accountants close books after the return; the engine allows the close any day from M/A/E, so the order is caller-controlled and the tax measurement is order-dependent.
- The close does not snapshot income anywhere the tax path reads, so `retained_earnings` is the only surviving record.
