# Stage 6 — Year-end (tax-aware)

**Stage verdict:** Partially functional.

**Scope:** `get_financial_report` advertised P&L view; `closePeriod`, `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents`, `buildFinancialReport`, `buildBalanceSheetReport`, `buildCashFlowReport`; day-365 finance order.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_financial_report` at 516), `src/farmbench/tools/registry/finance.ts#financeToolEntries` | source-verified | Report tool provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | Read-only. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Non-mutating. |
| Handler | `src/farmbench/tools/registry/observe.ts` (516+), `src/farmbench/tools/registry/finance.ts` (760) | source-verified | `buildCashFlowReport` called at finance.ts:760. |
| Engine mutation | `src/farmbench/engine/ledger.ts#closePeriod` (338), `#trialBalanceCents` (260), `#profitAndLossCents`, `#balanceSheetCents`, `#cashFlowCents` | source-verified | `closePeriod`/`trialBalanceCents` have no callers. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night sweep does not call `closePeriod`. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Period markers bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified | Filing/estimated-tax deadlines. |
| Ledger / NAV / scoring | `src/farmbench/engine/financial-report.ts#buildFinancialReport`, `#buildBalanceSheetReport`, `#buildCashFlowReport` | source-verified | `buildBalanceSheetReport` only used by `engine/farm-plan.ts:188`. |

## Positive path

`get_financial_report` publishes a P&L view (`observe.ts:516+`) and a cash-flow statement is built at `finance.ts:760`; the day-365 finance order runs property tax, loan settlement and tax audit through `createFinanceSystem`.

## Negative / guard path

The public report is not proof of period close or statements: `closePeriod` and `trialBalanceCents` have no production caller, `buildBalanceSheetReport` is used only by `engine/farm-plan.ts:188`, and no `close_period`/`get_balance_sheet` tool is registered. The advertised year-end close is therefore not exposed through the public surface.

## Findings

- TAX-03 (Medium): no period close / trial balance / balance-sheet tool — [findings-and-fixes.md](findings-and-fixes.md).
