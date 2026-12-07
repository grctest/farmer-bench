# Stage 4 - Trial balance

Trace `trialBalanceCents`; does it reflect the settled postings the agent sees?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `get_balance_sheet` |
| Reachable | Yes | source-verified | `finance-tax.ts:470` |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Yes | source-verified | derives from account totals |
| Observable/recoverable | Yes | source-verified | returned in tool data |

## Stage trace

- Tool/schema: `get_balance_sheet` and `close_period` response.
- Registration/availability: finance domain.
- Handler: `trialBalanceCents(ledger)` maps the chart of accounts to `accountBalanceCents` (`ledger.ts:424-432`).
- Engine mutation: none.
- Scheduler/Night caller: postings from night settlement are already folded into `accounts`.
- Persisted state/invariants: reads `ledger.accounts`.
- Observation/alert: agent sees per-account balances.
- Ledger/NAV: yes.
- Source symbol: `src/farmbench/engine/ledger.ts#trialBalanceCents`.
- Evidence class: source-verified.

## Assessment

Fully functional: the view is computed from the same account totals that postings update, so it reflects settled postings. No cached copy can drift.
