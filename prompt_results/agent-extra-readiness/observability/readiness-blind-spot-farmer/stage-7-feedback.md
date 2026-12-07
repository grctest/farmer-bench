# Stage 7: Feedback

After the chore, does readiness update so the agent can confirm resolution?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| readiness derived from live state each build | Pass | `buildObservation` re-reads `state.livestock` (`observe-views.ts:3131`) |
| observation cache invalidated on mutation | Pass | cache is keyed by state identity (`observe.ts:699,738-756`) |
| due reason clears after ledger update | Pass by construction | `careStatus` reads ledger timestamps (`care.ts:402-453`) |
| observed on a run | Not re-probed | runtime |

## Stage trace

- Tool/schema: `readiness.herdCare`.
- Handler: fresh projection per state object.
- Engine mutation: `husbandry_task` returns a new state.
- Observation/alert: next build recomputes `careStatus`.
- Ledger/NAV: care costs post to the ledger.

**Stage verdict: fully functional (source-verified); runtime not re-probed.**

