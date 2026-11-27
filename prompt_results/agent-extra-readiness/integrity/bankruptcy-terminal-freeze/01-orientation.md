# Stage 1 — Orientation

**Design claim.** `lat.md/scoring.md#NAV and outcomes`: bankruptcy forces the liquidation basis; `lat.md/runner-internals.md#Failure classification`: terminal/bankrupt runs stop further calls; the agent should see a terminal/bankrupt status.

**Source-verified surface.**
- `Observation.finance.navCents` (`engine/observe.ts:2458-2468`) uses `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` (`:2467`), so the *basis* shifts to forced, but there is no `bankrupt`, `reason` or `terminal` field in `Observation`.
- `get_credit_status` (`tools/registry/finance.ts:924`) exposes a credit decision, recorded rating, pending disbursements and what-if overrides; `get_lender_status` (`:1029`) exposes borrowing base/covenants. Neither surfaces `bankruptcyReason` or a blocked-call status.
- The `BANKRUPT` rejection envelope (`runner/dispatcher.ts:1143-1153`) includes `{reason: terminalReason}`, so the reason is discoverable only after a blocked call.
- `buildObservation` attaches `enablingTool` hints to notices generally, so after termination the agent can still read via `get_*` tools (the guard allows them).

**What works.** The NAV basis change is a passive signal that the farm is in terminal state, and reads stay available for audits.

**What is broken/missing.** The persona cannot see *why* it is bankrupt or that further non-read calls are blocked without triggering a rejection. No `bankruptcyReason` in any observation/read tool.

**Fix.** Add `terminal: {bankrupt, reason, blockedCalls: true}` to `Observation` and include `bankruptcyReason(state)` in `get_credit_status`/`get_lender_status` output.

**Evidence class:** source-verified. No runtime probe run.
