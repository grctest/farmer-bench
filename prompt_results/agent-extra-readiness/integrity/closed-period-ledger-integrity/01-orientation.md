# Stage 1 — Orientation

`lat.md/finance.md#Ledger` documents the double-entry contract and chart of accounts; `lat.md/invariants.md#Invariant hub` requires ledger balance.

**What works (`source-verified`).** `buildObservation` exposes `state.finance` (`cashCents`, `debtCents`, `operatingLineCents`, `navCents`, `observe.ts:2560-2570`). `get_balance_sheet` carries the trial balance (`tools/registry/finance-tax.ts:376`).

**What is broken/missing (`source-verified`).** `Observation.finance` has no `closed`/`closedAtTick` field; `get_credit_status` and `get_lender_status` do not surface closed-period status. Only the `close_period` result (`finance-tax.ts:354-357`) and `get_balance_sheet` carry trial balance. The agent cannot see whether a period is closed before posting, and cannot see that a post-close mutation was rejected. See F2.

**Fix.** Add `ledgerClosed`/`closedAtTick` to `Observation.finance` and to both named tools; register `get_ledger_status` returning `{trialBalance, balanceSheet, closed, closedAtTick}`. See F2 in `findings-and-fixes.md`.
