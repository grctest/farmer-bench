# Stage 7 - Credit access

Reconciling applications, scheduled disbursements, term loans, operating line,
interest, fees, cash, debt, receivables and NAV across clean, breached and
denied seasons.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`. |
| Reachable | pass | Read-only. |
| Executed | pass | Status handlers project persisted loans/scheduled items. |
| Effective | pass | NAV and debt come from state, not caller labels. |
| Observable/recoverable | pass | Obligations name due days and enabling tools. |
| Settled/durable | pass | NAV breakdown is reconciled by an assertion (`src/farmbench/engine/scoring.ts#assertNavBreakdownReconciles`). |
| Repeatable/economical | not verifiable | No season run across clean/breached/denied states. |

## Trace

- Public tool/action and schema: `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`.
- Registration/availability: reads.
- Handler: finance registry.
- Engine mutation: none.
- Scheduler/Night caller: interest accrual (`lending-night.ts:71`), disbursement settlement (`finance.ts:733`).
- Persisted state/invariants: term loans, scheduled disbursements, operating line, markers.
- Observation/alert: covenant/line/loan deadlines (`finance.ts:239-243`).
- Ledger/NAV: `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:1028`), `#assertNavBreakdownReconciles`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:117`).
- Source symbol: `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`.
- Evidence class: source-verified wiring; reconciliation across seasons not established.

## Notes

Because no run was executed, this audit can only confirm that the read paths and
reconciliation assertions exist, not that cash, debt and NAV actually agree at
the end of each of the three seasons. That remains **not verifiable** here.
