# Stage: event response

Design intent: `lat.md/testing-readiness.md#Stress horizons and comparability` warns that advisory scores must not be mistaken for settlement. The prompt asks that `scoreEventResponse` adds no NAV; only real loss mitigation changes the outcome.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `respond_to_incident` returns `responseScore` (`src/farmbench/tools/registry/emergency-response.ts:84-93`). |
| Reachable | Yes | phase `M/A/E`; requires an open incident. |
| Executed | Yes | the score is computed after `respondToIncident` succeeds (`:57-83`). |
| Effective | Advisory | the score is a number in `data`; the returned state is `result.state` from the incident engine (`:84-93`). |
| Observable/recoverable | Yes | `responseBasis: 'event'` or `'ADVISORY_ONLY'` labels the number (`:89-92`). |
| Settled/durable | N/A | the score is not persisted. |
| Repeatable/economical | Yes | pure function of severity/stage/response (`src/farmbench/engine/events.ts:1385-1405`). |

## Per-stage trace

- **Tool/schema:** `respond_to_incident` with `incidentId` and `action` (`src/farmbench/tools/registry/emergency-response.ts:44-96`).
- **Engine mutation:** `respondToIncident` performs the playbook action; real losses are mitigated by containment, not by the score.
- **Score:** `scoreEventResponse({severity, stage}, contained ? 'mitigated' : 'monitored')` returns a [0,1] number (`src/farmbench/engine/events.ts:1385-1405`).
- **Consumers:** only the tool response; the authority map records event breadth as `advisory-with-caller` with "response score is never folded into the scored outcome" (`src/farmbench/validity/authority-map.ts:55-60`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/events.ts#scoreEventResponse`.
- **Evidence class:** source-verified.

## Notes

The advisory cannot be harvested: a perfect response yields a score of at most 1 in the response payload, while cash/NAV move only through the incident engine's actual containment. Successful outcome.
