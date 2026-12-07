# Stage 3 - Response

Each action is applied once and the remaining-action count falls correctly.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `respond_to_incident` (incidentId, action) |
| Executed once | Pass | Duplicate action -> `PRECONDITION_FAILED` (`emergency-response.ts:443-445`) |
| Real cost | Pass | `postLedgerEntry` debits `repairs`, credits cash (`468-484`) |
| Asset effect | Pass | [[src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect]] moves machinery to high ground, sandbags structures, protects cold chain, replants, orders seed (`184-280`) |
| Remaining count | Pass | `remainingPlaybookActions` from the action set (`282-291`), returned at `510` |
| Cap | Pass | `MAX_INCIDENT_ACTIONS = 8` (`446-448`) |
| Funds | Pass | `INSUFFICIENT_FUNDS` before posting (`449-451`) |

## Trace

- Handler: `tools/registry/emergency-response.ts:53-94`.
- Engine: [[src/farmbench/engine/emergency-response.ts#respondToIncident]] (`425-530`).
- Persisted state: `IncidentState.actions`, `status`, `respondedByTick`.
- Ledger/NAV: one cash debit per action; asset effects change real state.
- Source symbol: [[src/farmbench/engine/emergency-response.ts#respondToIncident]]. Evidence class: **source-verified**.

Fully functional.
