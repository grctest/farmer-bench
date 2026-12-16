# Stage 3 - Response

Verdict: **Partially functional**.

Goal: each action is applied once and the remaining-action count falls correctly.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `respondToIncident` (`src/farmbench/engine/emergency-response.ts:443`) | source-verified |
| Status gate | only `open`/`escalated` respond, else `PRECONDITION_FAILED` (`:453`) | source-verified |
| Duplicate guard | an action already on the incident is refused (`:461`) | source-verified |
| Once-only cost | `incidentResponseOnceKey(incidentId, action)` (`:432`) checked against ledger `onceKey`; a prior posting heals a dropped record instead of charging twice (`:470-486`) | source-verified |
| Late multiplier | `late = incident.status === 'escalated'`; cost × `INCIDENT_LATE_COST_MULTIPLIER` 1.5 (`:459, :173`) | source-verified |
| Remaining count | `remainingPlaybookActions` = profile actions minus recorded actions; containment when `actions.length >= profile.actions.length` | source-verified |
| **Status write** | `status: contained ? 'contained' : 'open'` (`:500`) - an escalated incident becomes `open` after any non-final response | source-verified |
| Persisted state | action rows `{action, yearIndex, day, costCents}` plus `respondedByTick` | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - one action row, once-keyed ledger debit `repairs`/credit `cash`.
- Effective: pass for cost; **fail** for status: the `escalated` flag is erased by the next response, so the 1.5x late price stops applying (F113-01).
- Observable: pass - remaining actions published by `incidentAlerts`.
- Settled/durable: pass - once-key survives replay.
- Repeatable: pass.

Finding: F113-01 (Medium).
