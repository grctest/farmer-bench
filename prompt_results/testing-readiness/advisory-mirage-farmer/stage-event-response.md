# Stage: event response

Design intent: `lat.md/events-markets.md#Events` and the prompt say `scoreEventResponse` must not add NAV; only real loss mitigation changes the outcome.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `respond_to_incident` returns `responseScore`. |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | `scoreEventResponse` called (`src/farmbench/tools/registry/emergency-response.ts:72-83`). |
| Effective | Yes (advisory only) | the score is returned in `data`, never written to state or NAV. |
| Observable/recoverable | Yes | `responseBasis: 'event'` or `'ADVISORY_ONLY'` (`:89-92`). |
| Settled/durable | N/A | not persisted. |
| Repeatable/economical | Yes | pure function of severity/stage/response (`src/farmbench/engine/events.ts:1376-1393`). |

## Per-stage trace

- **Tool/schema:** `respond_to_incident` performs a playbook action.
- **Real effect:** `respondToIncident` charges repair cost and marks containment; that is the settlement that changes the farm (`src/farmbench/engine/emergency-response.ts`).
- **Advisory effect:** the score is computed after the action and returned only.
- **Ledger/NAV:** none from the score; the incident losses and repair costs are the real ledger effects.
- **Source symbol:** `src/farmbench/engine/events.ts#scoreEventResponse`.
- **Evidence class:** source-verified.

## Notes

Fully functional advisory separation: a perfect response score is not credited, and a bad score is not charged beyond the real incident loss.
