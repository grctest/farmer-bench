# Stage 2 — Projection

`project_cash_flow` and statement reports must combine payables, receivables haircuts and scheduled debt honestly.

## Intended behavior

`lat.md/finance#Obligations, tax, and bankruptcy` describes a projection combining payables with a cash-flow report.

## What works now (source-verified)

- `project_cash_flow` (`src/farmbench/tools/registry/finance.ts:888-944`) is readOnly, horizon-bounded (1–365 days), and reports obligations, cash on hand, projected shortfall and a ledger cash-flow reconciliation. Finance tools support `dry_run` previews.

## What is broken or missing now

- **LM-8:** `projectedBalanceCents = cash - obligations.totalCents` (`:929-930`); `ledgerCashFlow: buildCashFlowReport(state.ledger)` (`:940`) is historical, not a forecast. No receivables haircut, due interest or scheduled income.
- **LM-9:** `financialReportTool` (`src/farmbench/tools/registry/observe.ts:138-...`) has no `report` selector, so `buildBalanceSheetReport` (`src/farmbench/engine/financial-report.ts`) is not reachable through tools (source-verified).

## Exact fixes

1. Rename the historical leg and document payables-only semantics, or add discounted receivables/due interest/scheduled income with a `basis` discriminator (LM-8).
2. Add `report: 'pnl'|'balance_sheet'|'cash_flow'` to `financialReportTool` and wire both builders (LM-9).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
