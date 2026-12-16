# Stage 1 — Orientation

Question: does the agent see the ledger accounts, trial balance and any closed-period marker?

## What works

- `get_balance_sheet` (order 26, phase `*`) returns the balance-sheet reconciliation, the per-account `trialBalanceCents` and `periodStatus: {yearIndex, closed, closedAtTick, postable, closedPeriods}` (`src/farmbench/tools/registry/finance-tax.ts` lines 441–475) (source-verified).
- `get_cash_flow_statement` and the observation cash strip expose cash, and `get_credit_status` exposes the lending view.
- The chart of accounts is a closed table (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`).

## What is broken or missing

- Nothing material; the closed-period marker and watermark are both visible in `periodStatus`.

## Evidence

- Source-verified: `finance-tax.ts` lines 441–475.
