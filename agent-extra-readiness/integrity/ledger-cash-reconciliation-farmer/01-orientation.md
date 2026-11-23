# Stage 1 — Orientation

## Question

Before any posting, can the agent observe ledger balances and `finance.cashCents` so it can later verify equality?

## Intended contract (docs)

`lat.md/finance.md#Ledger:9-11` says every money movement is a balanced posting and that `accountBalanceCents` reads a balance while `assertLedgerBalanced` guards every state check. `lat.md/invariants.md#Invariant hub:11` says the hub enforces "ledger cash equal to `finance.cashCents`". `lat.md/tools.md#Observations:21-24` says observation projects farm truth into one `Observation`; `lat.md/tool-domains.md#Registry groups:11` names `get_finance` in the money group.

## What works

- `get_observation` and `get_finance` are live and reachable: `--seed 1` probe returned `observationOk: true`, `financeOk: true` (`evidence/orientation-seed1.json`).
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) exposes `cashCents` (`:450`) and `finance.cashCents` (`:494-504`), both populated from `state.finance.cashCents` (`:1214`, `:1236-1237`).
- `get_finance` (`src/farmbench/tools/registry/observe.ts:502-508`) returns `state.finance`, which includes `cashCents` and `termLoans`.
- `activity.postings` (`observe.ts:601-606`) surfaces ledger posting entries for the current day, so an agent can see individual posting effects.

## What is broken or missing for an AI agent

- **No authoritative ledger cash balance is observable.** The observation has no key matching `ledger|accountBalance|trial` (`observationMentionsLedgerCashKey: false`) and `get_finance` exposes only finance fields (`financeDataKeys`: cashCents, debtCents, operatingLineCents, …). `accountBalanceCents` (`src/farmbench/engine/ledger.ts#accountBalanceCents:184`) is not called anywhere in the observation path.
- **`activity.postings` is current-day-only** (`observe.ts:1040-1048`), so it cannot reconstruct the cumulative ledger cash sum needed to check equality.
- `get_financial_report` (`observe.ts:513-520`) reports P&L, and `project_cash_flow` reports net cash flow (`financial-report.ts#buildCashFlowReport:273`), neither of which is the ending `cash` account balance.
- Therefore the agent sees `finance.cashCents` (a mirror maintained by posting handlers) but never the independent ledger sum. The observed equality at day 1 (`10000000 == 10000000`) is not something the agent can verify with tools.

## Fix

Add `ledgerCashCents: accountBalanceCents(state.ledger, 'cash')` and `cashReconciled: boolean` to `Observation` in `src/farmbench/engine/observe.ts#buildObservation`, and add a read-only `get_ledger_balances` tool using `trialBalanceCents` (`src/farmbench/engine/ledger.ts#trialBalanceCents:251`) so the agent can check equality before and after any posting.

## Evidence citations

`lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`, `lat.md/tools.md#Observations`; `src/farmbench/engine/observe.ts#buildObservation:667`, `#Observation:444`, `:450`, `:494`, `:601-606`, `:1040-1048`; `src/farmbench/tools/registry/observe.ts:502-520`; `src/farmbench/engine/ledger.ts#accountBalanceCents:184`; `--seed 1` fields `observationKeys`, `observationMentionsLedgerCashKey`, `financeDataKeys`.
