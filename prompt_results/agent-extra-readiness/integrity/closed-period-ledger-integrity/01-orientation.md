# Stage 1 — Orientation

**Design claim.** `lat.md/finance.md#Ledger`: every money movement is a balanced posting against a fixed chart of accounts; a closed period cannot be mutated; the agent should see ledger accounts, trial balance and a closed-period marker.

**Source-verified surface.**
- `CHART_OF_ACCOUNTS` (`engine/ledger.ts:59-114`) defines the accounts; `createLedgerState` (`:121-130`) opens a zeroed ledger with `postings: []` and no `closed` flag.
- `Observation.finance` (`engine/observe.ts:2458-2468`) carries `cashCents`, `debtCents`, `operatingLineCents`, `navCents` — no `closed`/`closedAtTick`/trial-balance field.
- `get_balance_sheet` (`tools/registry/finance-tax.ts:365-379`) returns `trialBalance: trialBalanceCents(state.ledger)`; `close_period` returns `trialBalance` and `closedAtTick` in its result (`:352-357`). `get_credit_status` (`:924`) and `get_lender_status` (`:1029`) do not surface ledger closure or trial balance.
- Enabling tools resolve via `tools/input-schema-fallbacks.ts`; actionable notices carry `enablingTool`.

**What works.** The agent can obtain a trial balance and balance sheet through a read tool, and the posting journal is in `state.ledger.postings`.

**What is broken/missing.** There is no persistent, agent-visible closed-period marker outside the `close_period` result. The `ledger.closed` flag is internal state; an agent that did not call `close_period` itself has no tool to learn whether the ledger is closed.

**Fix.** Add `ledgerClosed: boolean` and `closedAtTick: number | null` to `Observation.finance`, and include them in `get_credit_status`/`get_lender_status` payloads.

**Evidence class:** source-verified. No runtime probe run.
