# 01 — Orientation

**Stage question:** does the agent see the ledger accounts, trial balance, and any closed-period
marker?

## Design intent (doc-verified)

- `lat.md/finance.md#Ledger` says `CHART_OF_ACCOUNTS` defines the account set, `trialBalanceCents`
  verifies a closed period, and closing freezes further postings.
- `lat.md/tool-catalog.md` documents `get_balance_sheet` as the trial-balance and period-status
  surface; `close_period` publishes a trial balance.

## What works (runtime-probed)

`get_balance_sheet` is a `*`-phase read tool that returns the balance sheet, the full trial balance
and `periodStatus`:

- `trialBalance` has one row per chart account (50 rows at opening; 4 non-zero after one
  `sell_machine` posting).
- `periodStatus` exposes `{ yearIndex, closed, closedAtTick, postable, closedPeriods }`.
- `get_financial_report` and `get_cash_flow_statement` also read the same ledger via
  `buildFinancialReport` / `buildCashFlowReport`.

Probe (`probes/probe-closed-period.seed1.out`): at opening, `get_balance_sheet` returns
`periodStatus: { yearIndex: 0, closed: false, closedAtTick: null, postable: true, closedPeriods: [] }`.

## What is broken or missing

1. **No default observation of the ledger.** `src/farmbench/engine/observe.ts` / the prompt
   observation carries no ledger, trial-balance or period-status section. The agent only sees it if
   it calls `get_balance_sheet`; `get_finance` returns only cash/debt fields
   (`cashCents, debtCents, insolventDays, negativeCashDays, operatingLineCents,
   propertyTaxInstallmentsPaid, termLoans`).
2. **`get_credit_status` surfaces neither trial balance nor period status** (probe:
   `creditStatusHasTrialBalance: false`, `creditStatusHasPeriodStatus: false`). The prompt's
   specific question is answered negatively for that tool.
3. **No raw ledger/postings read tool.** `state.ledger.postings` is not exposed through any
   registered tool; only aggregates (`get_balance_sheet`, `get_financial_report`,
   `get_cash_flow_statement`) are visible. The postings list exists only in the server UI
   observation (`src/_elysia/app/src/sessions/observation.ts`), not the agent registry.
4. **The closed-period marker is opaque to the agent after a reopen.** `periodStatus.closed`
   comes from `programsState.applications` (`period_closed:<year>`), while `postable` comes from the
   transient `ledger.closedAtTick`. After a post-reopen they disagree (see 07).

## Fix

- Surface a compact `ledger` + `periodStatus` slice in `buildObservation` (or at least in
  `get_finance`) so orientation does not depend on an extra tool call.
- Include `trialBalance`/`periodStatus` in `get_credit_status` only if the credit tool is intended
  to be the finance home; otherwise document `get_balance_sheet` as the sole authority in the tool
  description/observation hints.
- Persist the closed-period record on the ledger itself (`closedYears`) rather than only in
  `programsState.applications`, so `periodStatus` has one authority.

