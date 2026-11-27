# Stage 4 — Incident response

Stage verdict: Fully supported by source — playbook actions, cash costs, deadlines, containment, asset effects, alerts, and one unmitigated-loss charge per missed deadline are wired.

## Scope

`open_incident`, `respond_to_incident`, `get_incident_status`; exact playbook actions, duplicate responses, escalation cost, loss posting, alerts, and bounded records.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (`open_incident`, `respond_to_incident`, `get_incident_status`) | source-verified |
| Provider schema / fallback / aliases | `incidentId`/`incident_id`, `action` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | handlers call `openIncident`/`respondToIncident` and return `remainingActions`, `deadlineDay`, `enablingTool` | source-verified |
| Engine mutation | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, `#openIncident`, `#respondToIncident`, `#advanceIncidentsNight`, `#incidentAlerts` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceIncidentsNight` (line 552) | source-verified |
| Persisted state / invariants | bounded incident/action records; `src/farmbench/engine/state/invariants-extra.ts` bounds | source-verified |
| Observation | `get_incident_status`, `incidentAlerts` in observation | source-verified |
| Ledger / NAV / scoring | response costs and unmitigated loss post through `src/farmbench/engine/ledger.ts#postLedgerEntry`; asset effects (machinery, cold chain) in state | source-verified |

## Positive path

Opening a flood incident exposes `move_machinery`/`sandbag`/`pump`; each response charges its published cost, protects a real asset, and raises containment; full containment stops further loss.

## Negative / guard path

Duplicate responses are rejected; an overdue unmitigated deadline posts one loss charge per deadline and escalates; `get_incident_status` reports remaining actions so recovery is actionable.

## Source citations

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, `#openIncident`, `#respondToIncident`, `#advanceIncidentsNight`, `#incidentAlerts`
- `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`

## Findings

No stage-specific finding.
