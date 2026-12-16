# Verification - incident-command responder farmer

## Recorded inputs

Seed `113`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `INCIDENT_PLAYBOOKS` / `IncidentKind` | `src/farmbench/engine/emergency-response.ts:40,158` |
| `MAX_INCIDENTS` 12, `MAX_INCIDENT_ACTIONS` 8, `MAX_UNMITIGATED_LOSSES` 4, `REPLANT_SEED_UNITS` 100 | `src/farmbench/engine/emergency-response.ts:161,164,166,168` |
| `openIncident` / `respondToIncident` | `src/farmbench/engine/emergency-response.ts:364,443` |
| `incidentResponseOnceKey` / `incidentLossOnceKey` | `src/farmbench/engine/emergency-response.ts:432,611` |
| `advanceIncidentsNight` / Night caller | `src/farmbench/engine/emergency-response.ts:622`; `src/farmbench/engine/labor-system.ts:531` |
| `incidentAlerts` / `incidentContainmentRate` | `src/farmbench/engine/emergency-response.ts:737,766` |
| `scoreEventResponse` / `activeHazardCount` | `src/farmbench/engine/events.ts:1382,1397` |
| `emergencyResponseToolEntries` (`open_incident`, `respond_to_incident`, `get_incident_status`) | `src/farmbench/tools/registry/emergency-response.ts:23,47,117` |

## What the source establishes

- Playbooks are per-kind data with real action costs; response costs post once through `(incident, action)` once-keys.
- Overdue losses post once per deadline key, capped at four, and scale down with containment.
- The event-response score is a pure number; the tool labels its basis and never settles it.

## What the source cannot establish

- Whether an incident-heavy 365-day run is profitable or even survivable on a fixed seed.
- Whether `open_incident` abuse is economically attractive (it only spends the agent's cash).
