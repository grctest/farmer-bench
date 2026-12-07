# Stage 1 — Orientation

The agent must see flood risk, incident status and at-risk equipment or cold stores.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Incident status tool | Open incidents, playbook progress, containment rate | `src/farmbench/tools/registry/emergency-response.ts:97-118` |
| Observation incidents | id, kind, status, remaining actions, deadline, loss/day | `src/farmbench/engine/observe.ts:2342-2354` |
| Flood protection counts | Protected machines/structures | `src/farmbench/engine/observe.ts:2351-2354` |
| Machine flood state | `floodSafe` in `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:769` |
| Structure flood state | `floodProtected` per structure | `src/farmbench/engine/observe.ts:2265-2273` |
| Cold-store state | **Not surfaced**; `coldStore` set only by an incident action | `src/farmbench/engine/emergency-response.ts:270-278` |
| Alerts | `incidentAlerts`, `FLOOD_ASSET_DAMAGE` -> `protect_flood_assets` | `src/farmbench/engine/emergency-response.ts:652-679`; `observe-alerts.ts:3294` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `get_incident_status`, `get_machinery_status`, observation block.
- **Registration/availability:** standard operations tools.
- **Handler:** projects persisted incidents and asset flags.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `extendedSystems.incidents`, `floodSafe`, `floodProtected`.
- **Observation/alert:** incident alerts point at `respond_to_incident`.
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/engine/observe.ts:2342-2354`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** Incidents and protection flags are visible, but at-risk cold stores are not identifiable: the only cold-store marker is set by an unrelated power-outage action.
