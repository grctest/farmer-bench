# Stage 1 - Orientation

Does the agent see ledger balances and `finance.cashCents` before any posting?

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:3336-3343`) includes a cash-flow view built from `finance.cashCents` and upcoming obligations: `Projected cash shortfall` is raised when payables exceed cash (`observe-views.ts:4638-4659`), and recent ledger postings are summarized from `state.ledger.postings` (`observe-views.ts:4595`).
- Read-only finance tools expose the same authority: financial statements are projections of the ledger (`lat.md/finance.md#Ledger`), and `get_upcoming_obligations`, `get_insolvency_status`, `project_cash_flow` and the financial-report tools are registered (`src/farmbench/tools/registry/finance.ts#financeToolEntries`).
- The observation is delivered by `get_observation` (`src/farmbench/tools/registry/observe.ts:337`) and by the runner's play/delegation loops (`runner/play.ts:175`, `runner/delegation.ts:126`).

## What is missing / residual risk

- The observation shows cash and aggregate views, not a side-by-side "ledger cash vs `finance.cashCents`" readout. A discrepancy is only observable indirectly (a rejected tool call), which is fine for fail-fast but gives the agent no diagnostic before acting. No finding: the hub rejects rather than silently continues.

## Verdict

Functional.
