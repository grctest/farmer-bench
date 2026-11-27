# Stage 7 — Observation and alerts (`term loan`)

**Stage verdict: Partially functional (source-verified; TL-01).**

| Gate | Evidence |
|---|---|
| Tools | `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `get_observation`. |
| Handler | `get_credit_status` derives rating/decision/prime/rate from state but accepts caller filing/collateral flags outside `whatIf` (`finance.ts:992-999`) — TL-01. |
| Engine | `creditDecision` at `:989` consumes those flags; `upcomingObligationItems` names term-loan due dates. |
| Scheduler/Night | Alerts/deadlines published in observation with enabling tools. |
| State/invariants | Read-only. |
| Ledger/NAV | No posting. |
| Symbols | `tools/registry/finance.ts#get_credit_status:933-1021`. |

**Evidence matrix:** terms/next payment/deadline/collateral disclosed — source-verified; forged filing flags accepted outside `whatIf` — source-verified gap (TL-01). Settlement derives the same flags from persisted state, so no cash mint.

**Finding TL-01 (Medium):** gate the five caller flags behind `whatIf` and echo them in `ignoredArgs` otherwise. **Regressions:** positive — recorded filings yield the recorded decision; negative — forged flags are ignored.
