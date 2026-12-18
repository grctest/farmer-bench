# Stage 1 — Orientation

**Question.** At the start of a season, can the agent see the ledger accounts, a trial balance, and any closed-period marker?

**Verdict.** Partly. The information exists, but only behind on-demand tools. The per-round observation the agent actually reasons over carries cash, finance counters, today's postings and notices, but no trial balance and no closed-period status. `get_credit_status` does not surface either one. Finding: **F5** (Medium).

## What the design promises

- `lat.md/finance.md#Ledger` (finance.md:13): `CHART_OF_ACCOUNTS` defines the account set, `postLedgerEntry` rejects unbalanced postings, `accountBalanceCents` reads a balance, `assertLedgerBalanced` guards every state check, and `closePeriod` plus `trialBalanceCents` verify a closed period.
- `lat.md/finance.md#Ledger` (finance.md:15): the chart covers asset, liability, equity, income and expense accounts; "Closing a period freezes further postings, and the statement helpers read only the journal".
- `lat.md/invariants.md#Invariant hub` (invariants.md:15): the hub enforces ledger cash equal to `finance.cashCents` and term loans equal to `termLoans`.

## What the agent actually sees

`Observation` (`src/farmbench/engine/observe.ts#Observation`, observe.ts:2674–3446) is the per-round slice. For money it carries:

- `cashCents` and `finance { cashCents, debtCents, operatingLineCents, navCents?, emergencyLoan? }` (observe.ts:2680, 2806–2818);
- `cashFlow { horizonDays, payableCents, overdueCents, runwayDays, critical }` (observe.ts:2791–2798), derived from `upcomingObligationItems` rather than from the ledger;
- `activity.postings: DayPostingObservation[]` (observe.ts:3434–3440), which is today's postings only: `{ id, memo, phase, tick, entries }` (observe.ts:2095–2102), filtered to the current clock day in `src/farmbench/engine/observe-views.ts` (observe-views.ts:5253–5270) and truncated to the newest 25 in the prompt (`src/farmbench/providers/prompt.ts`, prompt.ts:765–777);
- `notices`, including the one `PERIOD_CLOSED` notice written by the close tool.

There is no trial balance, no `closed` flag, no `closedAtTick` and no `postable` field anywhere in `Observation`. `lat.md` grep over the provider module finds no ledger reference at all.

The tool surface can supply what the observation omits:

| Tool | Source | Ledger/period content |
|---|---|---|
| `get_balance_sheet` | `src/farmbench/tools/registry/finance-tax.ts#get_balance_sheet` (finance-tax.ts:443–477) | balance-sheet reconciliation, `trialBalanceCents`, `periodStatus { closed, closedAtTick, postable, closedPeriods }` |
| `close_period` | `finance-tax.ts:379–439` | posts the close and returns `closedAtTick`, trial balance and balance sheet |
| `get_cash_flow_statement` | `finance-tax.ts:479–508` | cash in/out plus `buildFinancialReport` for the year window |
| `get_financial_report` | `src/farmbench/tools/registry/observe.ts` (observe.ts:635–646) | P&L only, no accounts or close status |
| `get_credit_status` | `src/farmbench/tools/registry/finance.ts#get_credit_status` (finance.ts:1262–1495) | credit decision, rating, product, line, term loans, next due; **no trial balance and no period status** |
| `get_finance` | observe.ts:624–634 | `state.finance` only |

So an agent can orient itself only if it already knows to call `get_balance_sheet`. Nothing in the default observation points at the ledger, the close tool, or the fact that a period is closed. The only prompt-visible trace of a close is the `PERIOD_CLOSED` notice, which is subject to the newest-25 notice slice.

## The operator view is richer than the agent view

The dashboard Money tab projects the trial balance, the newest 12 journal postings, ledger cash beside `finance.cashCents`, and `closed`/`closedAtTick` from the ledger (`src/_elysia/app/src/sessions/observation.ts#ledgerDeskView`, observation.ts:1755–1784). The run-detail route does the same and asserts the ledger is balanced (`src/_elysia/app/src/routes/runs.ts`, runs.ts:760–783). An operator can see period state that the agent cannot.

## What works

- The chart of accounts is a fixed, typed list (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`, ledger.ts:64–119), and every posting names one of its ids.
- `get_balance_sheet` is an admitted, always-available (`phase: '*'`) tool and returns exactly the orientation data the docs describe, including per-year close markers.
- Today's postings are delivered every round, so the agent can see the effect of its own trades without an extra call.

## What is broken or missing

**F5 (Medium).** The named `get_credit_status` path, and the default observation, do not expose the trial balance or the closed-period status. An agent that never calls `get_balance_sheet` cannot know a period was closed, cannot see the seal, and cannot distinguish "my post-close call was rejected" from any other failure. This is a discoverability gap in the closed-period guarantee, not a ledger arithmetic bug.

## How to fix

- Add a compact ledger slice to `Observation` (observe.ts:2674): `{ closed, closedAtTick, postable, trialBalanceDigest }`, built from the same projection as `get_balance_sheet` (`finance-tax.ts` `periodStatus`).
- Or extend `get_credit_status` (finance.ts:1262) with `periodStatus` and `trialBalanceCents`, reusing the `get_balance_sheet` code rather than recomputing it.
- Surface the latest `PERIOD_CLOSED` notice as a structured `periodStatus` field, not only as a notice that can fall out of the 25-notice slice.

## Evidence used

- source-verified: observe.ts:2095–2102, 2674–2818, 3434–3440; observe-views.ts:5253–5270; prompt.ts:765–777; finance.ts:1262–1495; finance-tax.ts:443–508.
- source-verified: `src/_elysia/app/src/sessions/observation.ts`:1755–1784; `src/_elysia/app/src/routes/runs.ts`:760–783.
- committed-artifact: `lat.md/finance.md` (finance.md:13–15); `lat.md/invariants.md` (invariants.md:15).
