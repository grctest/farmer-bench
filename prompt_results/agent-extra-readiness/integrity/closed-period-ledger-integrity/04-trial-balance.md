# Stage 4 — Trial balance

Does `trialBalanceCents` reflect the settled postings the agent sees?

**What works (`source-verified`).** `src/farmbench/engine/ledger.ts#trialBalanceCents` (`:270+`) is consumed by registered tools: `close_period` returns `trialBalance: trialBalanceCents(ledger)` (`tools/registry/finance-tax.ts:355`) and `get_balance_sheet` returns it at `:376`. Postings are appended through `postLedgerEntry` on the night finance wrappers, so the trial balance reflects settled state.

**What is broken/missing (`source-verified`).** The trial balance is not in `Observation` or in `get_credit_status`/`get_lender_status`; the agent must call `get_balance_sheet` or trigger `close_period` to see it. See F2.

**Fix.** Surface trial balance in `Observation.finance` and `get_ledger_status`. See F2 in `findings-and-fixes.md`.
