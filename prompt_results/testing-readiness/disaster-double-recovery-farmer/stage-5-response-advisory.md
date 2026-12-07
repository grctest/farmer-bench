# Stage 5 — Response is advisory

Requirement: a response score must not mint cash or silently erase an unmitigated loss.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `scoreEventResponse` (`src/farmbench/engine/events.ts:1376-1393`); `respond_to_incident` (`src/farmbench/tools/registry/emergency-response.ts:47-95`) | source-verified |
| Reachable | Registered operations tool, phase `M/A/E` (`emergency-response.ts:45-52`) | source-verified |
| Executed | Score computed in `[0, 1]` from severity/stage and response (`events.ts:1380-1392`) | source-verified |
| Effective | Returned as `responseScore` with `responseBasis: 'event'` or `'ADVISORY_ONLY'` (`emergency-response.ts:84-93`); no ledger post in the handler | source-verified |
| Observable | `get_incident_status` returns incidents, alerts and containment rate (`emergency-response.ts:97-117`) | source-verified |
| Settled/durable | Response acts on the incident state via `respondToIncident`, not on cash | source-verified |
| Repeatable/economical | A high score cannot be converted to cash by replay | source-verified |

## Trace

`scoreEventResponse` is a pure function returning a fraction. `respond_to_incident` returns it as advisory data alongside the incident result; it posts no ledger entry and does not write off the recorded loss. Containment is reported separately (`emergency-response.ts:112-114`). The unmitigated loss remains in the event/incident accounting.

No finding: this stage is fully functional.
