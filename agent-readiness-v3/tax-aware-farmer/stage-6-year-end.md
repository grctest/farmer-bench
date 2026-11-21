# Stage 6 — Year-end: period close, trial balances and statement derivation

Intended behavior: `lat.md/finance.md#Ledger` states that `createLedgerState`, `postLedgerEntry`, `closePeriod` and `trialBalanceCents` verify a closed period, and that `profitAndLossCents`, `balanceSheetCents` and `cashFlowCents` derive statements from the same postings. `lat.md/finance.md#Lifecycles and reports` adds `buildFinancialReport`, `buildBalanceSheetReport` and `buildCashFlowReport`. A tax planner should be able to close the year, reconcile a trial balance, and derive the return from the same postings.

## What works now

- **The ledger is genuinely double-entry and balanced.** `postLedgerEntry` validates entries and rejects unbalanced postings (`src/farmbench/engine/ledger.ts:127-181`); `assertLedgerBalanced` guards state (`:204`). In the seed-1 year probes the ledger stayed balanced and `assertStateInvariants` passed at the year boundary.
- **Statement helpers derive from postings.** `profitAndLossCents` (`:237`), `trialBalanceCents` (`:251`), `balanceSheetCents` (`:271`) and `cashFlowCents` (`:300`) are implemented, and `buildFinancialReport` (`src/farmbench/engine/financial-report.ts:76`) computes period totals from postings with optional monthly/category slices. `buildBalanceSheetReport`/`buildCashFlowReport` wrap the ledger helpers (`:253,268`).
- **`get_financial_report` is reachable in all phases** and returned a real windowed P&L in the probe (`src/farmbench/tools/registry/observe.ts:513`). `get_nav_breakdown` exposes the NAV fold used by scoring.
- **Tax settlement at year end is real** (Stage 4): extension memo, underpayment penalty and audit all post ledger entries through the Night sweep, so the year-end ledger reflects them.

## What is broken or missing now

- **`closePeriod` has no caller in production.** A whole-tree search finds only its definition (`src/farmbench/engine/ledger.ts:329`). Income and expense accounts are never closed into `retained_earnings` at year end; the 365-day run ends with all P&L accounts still carrying the year's balances. `trialBalanceCents` likewise has no caller outside `ledger.ts`.
- **No trial-balance tool.** There is no agent-facing tool that returns `trialBalanceCents`, `balanceSheetCents` or `buildBalanceSheetReport`. `get_financial_report` ignores a `report` argument and only returns the P&L shape; `buildBalanceSheetReport` is used internally by `src/farmbench/engine/farm-plan.ts:188` and by validity methodology, not by the tool surface.
- **The return is not derived from postings.** `file_tax_return` computes from caller arguments (Stages 2/4); `get_tax_forms` previews from caller arguments. The design promise that statements and filings come from "the same postings" is not realized — the ledger report and the tax form are independent calculation paths that can disagree (Stage 1 probe showed a 6M-cent taxable-income disagreement between the two tools on the same nominal income).
- **`buildCashFlowReport` is only exposed indirectly** through `project_cash_flow`'s `ledgerCashFlow` (`src/farmbench/tools/registry/finance.ts:984`), which is payables-oriented; there is no dedicated cash-flow statement tool.
- **Period boundaries are per-year but not closed.** `clock.day` rolls from 365 to 1 with `ticks: 1460`, but no subsystem snapshots a closed book for the year; multi-year runs carry cumulative account balances forward.

## Exact fixes

1. Call `closePeriod(state.ledger, clock, 'Year-end close <year>')` in the day-365 Night sweep (`src/farmbench/engine/finance/lending-night.ts:90-92`), alongside the tax extension/penalty posts, and verify `assertLedgerBalanced` after the close.
2. Add a `close_period` read/check tool that returns `trialBalanceCents` and the `balanced` flag so an agent can verify the year before filing.
3. Add `get_balance_sheet` and `get_cash_flow_statement` tools wrapping `buildBalanceSheetReport`/`buildCashFlowReport` (`financial-report.ts:253,268`), and let `get_financial_report` accept `report: 'income'|'balance_sheet'|'cash_flow'`.
4. Derive `get_tax_forms` and `file_tax_return` from `buildFinancialReport` plus the recorded `TaxAssetBasis` seam (Stages 2–4) so the filing, the trial balance and the P&L reconcile by construction.
5. Add a golden test asserting that after a full seed-1 year the trial balance sums to zero, the balance sheet reconciles, and the filed return's income equals the ledger-derived income.
