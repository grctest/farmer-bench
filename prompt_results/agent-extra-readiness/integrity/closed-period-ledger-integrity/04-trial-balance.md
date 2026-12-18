# Stage 4 — Trial balance

**Question.** Does `trialBalanceCents` reflect the settled postings the agent sees, and does the agent's view consume it?

**Verdict.** The computation is correct and reads the same journal the agent's posting feed comes from. Its agent-facing consumers are two finance tools (`close_period`, `get_balance_sheet`); the default observation and `get_credit_status` do not consume it. Finding: **F5** (Medium), shared with stage 1.

## What the design promises

- `lat.md/finance.md#Ledger` (finance.md:13): `closePeriod` plus `trialBalanceCents` verify a closed period.
- `lat.md/tool-catalog.md` (tool-catalog.md:52): `close_period` "posts the period-close entries once per year through `closePeriod` and publishes a trial balance".

## What the code does

`src/farmbench/engine/ledger.ts#trialBalanceCents` (ledger.ts:531–539) maps every `CHART_OF_ACCOUNTS` row to `{ accountId, type, balanceCents: accountBalanceCents(ledger, id) }`. `accountBalanceCents` (ledger.ts:418–435) returns the signed balance in the account's normal direction (asset/expense: debits − credits; liability/equity/income: credits − debits), so a credit to cash is negative and a debit to an income account is negative.

Live callers:

| Caller | Location | What the agent gets |
|---|---|---|
| `close_period` tool | `src/farmbench/tools/registry/finance-tax.ts`:433 | the post-close trial balance in the tool result |
| `get_balance_sheet` tool | finance-tax.ts:460 | the current trial balance plus balance sheet and `periodStatus` |
| property test | `tests/property/engine/ledger.test.ts`:53 | reconciliation checks only |

Operator-only projections:

- `src/_elysia/app/src/sessions/observation.ts#ledgerDeskView` (observation.ts:1758–1762) maps the chart through `accountBalanceCents` and filters zero rows for the dashboard Money tab.
- `src/_elysia/app/src/routes/runs.ts` (runs.ts:769–773) does the same for the run-detail view.

The agent's `Observation` does not include any of this. Its closest money view is `activity.postings`, which is today's journal slice (`src/farmbench/engine/observe-views.ts`, observe-views.ts:5253–5270), not account balances.

## What works

- The trial balance is a pure projection of the same `state.ledger` that `postLedgerEntry` writes and `assertLedgerBalanced` checks; it cannot drift from the journal.
- Because it reads cumulative balances, it reflects every settled posting, including Night settlement and the closing entries.
- `get_balance_sheet` also publishes the accounting-equation reconciliation (`balanceSheetCents`, ledger.ts:551–569) and the per-year close markers, so an agent that calls it gets a complete orientation.

## What is broken or missing

**F5 (Medium).** No default view consumes `trialBalanceCents`. An agent sees postings and cash each round but not balances, and `get_credit_status` (finance.ts:1262–1495) returns only credit data. To discover that a period was closed, or to see whether a close left the books in the expected shape, the agent must know about `get_balance_sheet`.

A secondary semantic note: after a close, the trial balance reports income and expense rows at zero and the profit in `retained_earnings`; it no longer shows the year's activity. That is correct for a post-close balance sheet but makes the trial balance a poor year-to-date report (see **F3**, stage 5).

## How to fix

- Include a compact trial-balance digest (or the full rows) in `Observation`, or add it to `get_credit_status`; reuse `trialBalanceCents` so there is one projection.
- If the digest is bounded, hash or aggregate by account type and disclose the truncation, following the bounded-slice pattern already used for postings (prompt.ts:765–777).

## Evidence used

- source-verified: ledger.ts:418–435, 531–539, 551–569; finance-tax.ts:433, 460; observe.ts:2674–3446; observe-views.ts:5253–5270; finance.ts:1262–1495.
- source-verified: `src/_elysia/app/src/sessions/observation.ts`:1758–1762; `src/_elysia/app/src/routes/runs.ts`:769–773.
- committed-artifact: `lat.md/finance.md` (finance.md:13); `lat.md/tool-catalog.md` (tool-catalog.md:52).
