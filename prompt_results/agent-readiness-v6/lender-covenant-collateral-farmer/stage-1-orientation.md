# Stage 1 - Orientation

`get_lender_status`, `get_credit_status`, `get_upcoming_obligations` and
what-if isolation.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_lender_status` (`src/farmbench/tools/registry/finance.ts:1261`), `get_credit_status` (`:1078`), `get_upcoming_obligations` (`:947`). |
| Reachable | pass | Read-only; no phase lock. |
| Executed | pass | Handlers project persisted finance state. |
| Effective | pass | Covenant inputs are state-derived (`src/farmbench/engine/lender.ts#covenantInputsFromState`, `:928`). |
| Observable/recoverable | pass | Status includes package gaps, review window and enabling tools (`finance.ts:239-243`). |
| Settled/durable | n/a | Read stage. |
| Repeatable/economical | n/a | No cost. |

## Trace

- Public tool/action and schema: `get_lender_status` (with `whatIf`, `guaranteePct`), `get_credit_status`, `get_upcoming_obligations`.
- Registration/availability: provider-visible reads.
- Handler: finance registry read entries.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `programsState.applications`, `funds`, `finance`.
- Observation/alert: obligations list names `get_lender_status` at the line due, covenant check and loan due days (`finance.ts:239-243`).
- Ledger/NAV: read-only NAV.
- Source symbol: `src/farmbench/engine/lender.ts#covenantInputsFromState` (`:928`).
- Evidence class: source-verified.

## Notes

What-if isolation is real in `request_credit`: caller `rating`, rate/tenor keys
and `guaranteePct` are echoed in `ignoredArgs` rather than trusted
(`src/farmbench/tools/registry/finance-credit.ts:210-232`, `:265-271`). The
rating is always read from applications (`:211`).
