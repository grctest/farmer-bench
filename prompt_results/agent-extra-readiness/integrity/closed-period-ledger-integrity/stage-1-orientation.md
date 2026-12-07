# Stage 1 - Orientation

Read the finance docs; does the agent see the ledger accounts, trial balance, and any closed-period marker?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `get_balance_sheet`, `close_period` |
| Reachable | Yes | source-verified | finance registry |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Partial | source-verified | trial balance yes, closed marker no |
| Observable/recoverable | Partial | source-verified | closed flag not reported |

## Stage trace

- Tool/schema: `get_balance_sheet` (`finance-tax.ts:459-473`), `close_period` (`398-455`), `get_credit_status` (`finance.ts:1078+`).
- Registration/availability: finance domain, always available in season.
- Handler: `get_balance_sheet` returns `buildBalanceSheetReport(state.ledger)` + `trialBalanceCents(state.ledger)`.
- Engine mutation: none for reads.
- Scheduler/Night caller: night settlement posts; close is a day tool.
- Persisted state/invariants: `LedgerState.closed` / `closedAtTick` (`ledger.ts:54-57`) are part of state.
- Observation/alert: `close_period` appends a `PERIOD_CLOSED` notice, but no tool reports the current closed status.
- Ledger/NAV: trial balance is exposed.
- Source symbol: `src/farmbench/tools/registry/finance-tax.ts` (`get_balance_sheet`, `close_period`).
- Evidence class: source-verified.

## Assessment

The agent can see accounts and the trial balance, but there is no durable, queryable closed-period marker (`get_credit_status` and `get_balance_sheet` do not include `closed`/`closedAtTick`). Since the tool also resets the flag (stage 5/7), the agent has no way to observe period sealing. See FB12-M1.
