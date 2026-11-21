# Stage 2 — Projection

**Question:** do `project_cash_flow` and the statement reports combine payables, receivables haircuts and scheduled debt honestly, and can the agent preview cash decisions safely?

## Intended behavior (design docs)

`project_cash_flow` combines the payable-wall items with `buildCashFlowReport` to report the projected balance and shortfall (`lat.md/finance.md#Obligations, tax, and bankruptcy`). Statements derive from the same double-entry postings: `buildFinancialReport`, `buildBalanceSheetReport`, `buildCashFlowReport` (`lat.md/finance.md#Lifecycles and reports`). Finance is a dry-run domain: mutation tools can be previewed on isolated state and `withDryRun`/`invokeDryRun` run the preview without touching farm state (`lat.md/tool-domains.md#Dry run`).

## What works now (seed 1, probes A, B, D, F)

- `project_cash_flow` is registered, read-only, phase `*`, accepts `horizonDays`/`horizon_days` (1-365) and returns `obligations`, `cashOnHandCents`, `projectedBalanceCents`, `shortfallCents`, `critical` and `ledgerCashFlow` (`src/farmbench/tools/registry/finance.ts:932-987`). Probe A on day 1: cash 10,000,000, payables 450,000, projected 9,550,000, shortfall 0, `critical:false`.
- It reads the real payable wall via `upcomingObligationItems(state, requested)` (`src/farmbench/engine/finance/obligations-night.ts:55`) and subtracts the total from `state.finance.cashCents` (`src/farmbench/tools/registry/finance.ts:972-984`). Scheduled debt is included to the extent term loans appear in the wall (`obligations-night.ts:131-143`); probe B after borrowing showed the revision reflected immediately (cash on hand 11,000,000 after a 1,000,000 draw).
- `ledgerCashFlow` is `buildCashFlowReport(state.ledger)` (`src/farmbench/tools/registry/finance.ts:984`), which delegates to `cashFlowCents` over posted entries (`src/farmbench/engine/financial-report.ts:268-274`).
- `get_financial_report` returns a P&L window with `revenueCents`, `expensesCents`, `netCents`, `byAccount` from `buildFinancialReport` (`src/farmbench/tools/registry/observe.ts:134`, `:235`).
- **Dry run verified (probe D):** `toolAcceptsDryRun` is true for `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, `request_credit`, `pay_estimated_tax`, `project_cash_flow` and `get_upcoming_obligations` (`src/farmbench/tools/registry.ts:205`). A `borrow_operating_line { amountCents: 1_000_000, dry_run: true }` returned `OK` with `stateChanged:true` in the preview and `previewChanges:['finance','ledger']`, while real cash stayed 10,000,000 and debt 0. A dry `repay_operating_line` with no debt returned `INVALID_AMOUNT` honestly.

## What is broken or missing now

- **LM-8 (Medium, NEW): the projection is payables-only, and its "cash flow" leg is historical.** `projectedBalanceCents = cash − obligations.total` (`src/farmbench/tools/registry/finance.ts:973-974`). It does not include receivables, haircuts on deferred receivables (`deferredSaleClawbackCents`, `src/farmbench/engine/scoring.ts`), projected crop/livestock income, scheduled interest, or the household draw. `ledgerCashFlow` is `buildCashFlowReport(state.ledger)` with no tick window, i.e. all posted history, not a forecast; on a day-1 farm it reported `cashInCents:10,000,000, netCents:10,000,000` from the opening equity posting (probe A). The design sentence in `lat.md/finance.md#Obligations, tax, and bankruptcy` is literally true but can be read as promising more honesty than the code delivers.
- **LM-9 (Medium, NEW): no agent tool exposes the balance-sheet report.** `buildBalanceSheetReport` is only called internally by `farm-plan.ts:188`; `get_financial_report` accepts `days`, `from_day`/`to_day`, `monthly`, `category` but no `report` selector (`src/farmbench/tools/registry/observe.ts:134-162`), and probe A's `{ report: 'cash_flow' }` was silently ignored (it returned a P&L window). `get_nav_breakdown` is the only balance-sheet-like view for an agent.

## Exact fixes

1. **LM-8:** either rename `ledgerCashFlow` to `historicalLedgerCashFlow` and state in the tool description that projection is payables-only, or extend `project_cash_flow` to include discounted receivables (reuse the haircut logic behind `deferredSaleClawbackCents`), due interest (`accrueInterest` rate × debt × horizon) and known scheduled income with an explicit haircut field. Add a `basis: 'payables_only' | 'with_receivables'` discriminator so the agent cannot mistake the two.
2. **LM-9:** add `report: 'pnl' | 'balance_sheet' | 'cash_flow'` to `financialReportTool` and wire `buildBalanceSheetReport` and `buildCashFlowReport` (`src/farmbench/engine/financial-report.ts:253`, `:268`); reject unknown values with `VALIDATION_ERROR` instead of ignoring them.
3. Keep dry-run wrapping on all finance mutations; add a regression that a dry `request_credit`/`repay_operating_line` leaves `stateHash` unchanged.
