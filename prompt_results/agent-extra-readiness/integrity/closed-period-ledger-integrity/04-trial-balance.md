# 04 — Trial balance

**Stage question:** trace `trialBalanceCents`; does it reflect the settled postings the agent sees?

## What works (source-verified + runtime-probed)

`src/farmbench/engine/ledger.ts#trialBalanceCents` (line 531) maps `CHART_OF_ACCOUNTS` to
`{ accountId, type, balanceCents }` using `accountBalanceCents`, so it is a pure projection of the
journal.

**Live callers (only two, both in `src/farmbench/tools/registry/finance-tax.ts`):**

- `close_period` (line 433) — returns the post-close trial balance;
- `get_balance_sheet` (line 460) — returns the current trial balance plus `periodStatus`.

There is no duplicate/independent trial-balance computation in the agent surface.

**Runtime probe:** `get_balance_sheet.trialBalance` was byte-for-byte equal to
`trialBalanceCents(state.ledger)` (`matchesEngine: true`), 50 rows, 4 non-zero accounts, and the
`cash` row (10,312,375) equalled `state.finance.cashCents` (10,312,375).

After `close_period`, the returned trial balance showed income and expense accounts at zero
(`incomeExpenseAfterClose: 0`), with the net moved to `retained_earnings` — the property test
`period close clears income and expense balances into retained earnings` also passes.

## What is broken or missing

- **Trial balance is not on the default observation**, only behind `get_balance_sheet` /
  `get_financial_report` (see 01).
- **After a post-close, later-tick posting, the trial balance and the closed marker disagree**:
  `get_balance_sheet.periodStatus.closed` stays `true` (from `period_closed:0`) while the trial
  balance has non-zero crop-sales income again (probe: postingsCount 4 after reopen). The agent
  therefore sees "closed" next to reopened P&L.

## Fix

- Include a trial-balance digest in the default observation (or at least the `periodStatus` +
  P&L top-level totals).
- Drive `periodStatus.closed` from the same persisted record the writer checks, so trial balance
  and status cannot disagree (see `findings-and-fixes.md`, finding F3).

