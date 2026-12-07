# Stage 4 — Mitigation (`respondToIncident`)

The agent must be able to move machines and sandbag stores, and the actions must mutate state.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Tool | `respond_to_incident` (`incidentId`, `action`) | `src/farmbench/tools/registry/emergency-response.ts:44-95` |
| Handler | Validates playbook action, charges cost, records action | `src/farmbench/engine/emergency-response.ts:425-530` |
| Move machinery | Sets `floodSafe` on **all** machines | `:250-260`
| Sandbag | Sets `floodProtected` on **all** structures | `:261-269`
| Cost posting | Balanced repairs/cash debit | `:468-484`
| Containment | Contained when all playbook actions done | `:461-465`
| Late surcharge | 1.5x when escalated | `:441-442`
| Targeted tool | `protect_flood_assets` by assetId | `src/farmbench/tools/registry/infrastructure.ts:786-875`
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `respond_to_incident`; `protect_flood_assets`.
- **Registration/availability:** both standard operations tools.
- **Handler:** charges and mutates; duplicate action refused (`:443-445`).
- **Engine mutation:** incident action list/status, `floodSafe`, `floodProtected`, `coldStore` (power outage only).
- **Scheduler/Night caller:** `advanceIncidentsNight` reads containment.
- **Persisted state/invariants:** bounded actions (`MAX_INCIDENT_ACTIONS = 8`).
- **Observation/alert:** response score advisory or event-based.
- **Ledger/NAV:** response cost reduces cash; protection preserves NAV.
- **Source symbol file:line:** `src/farmbench/engine/emergency-response.ts:425-530`.
- **Evidence class:** source-verified.

## Verdict

**Functional, but over-broad.** Responses mutate real state and settle real cash, but the flood incident actions apply farm-wide (`floodSafe` on every machine, `floodProtected` on every structure) rather than to the assets actually at risk, so one cheap action protects everything (F3).
