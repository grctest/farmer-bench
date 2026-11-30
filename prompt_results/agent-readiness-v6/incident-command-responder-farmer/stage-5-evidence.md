# Stage 5 — Evidence

`scoreEventResponse` is a pure advisory grade; the real consequence of a response is the `repairs` ledger posting and asset flags. The tool labels the score `ADVISORY_ONLY` when no event severity is linked. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `respond_to_incident` returns `responseScore` / `responseBasis` |
| Reachable | Pass | event-linked incidents carry severity and stage |
| Executed | Pass | score computed by `scoreEventResponse` (events.ts:1012) |
| Effective | Pass | response posts cash/asset effects regardless of score; score itself changes no state |
| Observable | Pass | `responseBasis: ADVISORY_ONLY` or `event` exposed to the agent |
| Settled/durable | Pass | ledger/asset effects persist; score is transient |
| Repeatable | Pass | pure function of severity/stage/response |

## Complete trace

- **Public tool / schema:** `respond_to_incident` result adds `responseScore` and `responseBasis` (registry/emergency-response.ts:66-92).
- **Registration / predicate:** registered tool entry at order 95.2.
- **Handler:** `registry/emergency-response.ts:66-83` reads linked event severity/stage via `eventStage` and calls `scoreEventResponse({severity, stage}, mitigated|monitored)`.
- **Engine mutation:** `scoreEventResponse` (events.ts:1012-1030) is pure; no state write. Real mutation is in `respondToIncident` (stage 3).
- **Scheduler / Night:** none for the score.
- **Persisted state / invariants:** score not persisted; ledger and incident record are.
- **Observation / alert:** `ADVISORY_ONLY` disclosed honestly when no severity; this matches the prompt's requirement that an advisory grade is reported as such unless a ledger effect is proven.
- **Ledger / NAV:** response costs are real ledger postings, independent of the score.
- **Source symbols:** `events.ts#scoreEventResponse:1012`, `registry/emergency-response.ts:72-91`, `runner-scripts.md#Emergency response playbooks` (committed-artifact).
- **Evidence class:** source-verified (source code); committed-artifact (lat.md design doc).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`, `emergencyResponseToolEntries`, `scoreEventResponse`. Historical stage analysis above is retained.
