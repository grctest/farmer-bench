# Stage 4 — Trial balance

**Design claim.** `lat.md/finance.md#Ledger`: `trialBalanceCents` derives statements from the same postings; the prompt asks whether the agent's view consumes it.

**Source-verified implementation.** `src/farmbench/engine/ledger.ts#trialBalanceCents` (`:270-278`) maps `CHART_OF_ACCOUNTS` to `{accountId, type, balanceCents: accountBalanceCents(ledger, account.id)}`. It reads only the journal-derived account totals, so it cannot diverge from postings.

**Live callers.**
- `tools/registry/finance-tax.ts:355` — `close_period` result includes `trialBalance`;
- `tools/registry/finance-tax.ts:376` — `get_balance_sheet` result includes `trialBalance`;
- `tests/property/engine/ledger.test.ts:53,208` — reconciliation property and type contract.

**What works.** The agent can call `get_balance_sheet` at any phase (`phase: '*'`) and see the full per-account trial balance derived from settled postings, plus `buildBalanceSheetReport` output (`:375`). After a close, `close_period` itself returns the post-close trial balance (`:355`) and balance sheet (`:356`).

**What is broken/missing.** `get_credit_status` and `get_lender_status` (the tools the prompt explicitly names) do not surface the trial balance or closed-period status. A persona that only calls those two tools cannot see the journal state. There is no `get_ledger_status` tool.

**Fix.** Add `trialBalanceCents(state.ledger)` and `{closed, closedAtTick}` to `get_credit_status`/`get_lender_status` payloads, or register `get_ledger_status`.

**Evidence class:** source-verified. No runtime probe run.
