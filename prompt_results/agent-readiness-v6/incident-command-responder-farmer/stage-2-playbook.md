# Stage 2 - Playbook

Verdict: **Fully functional**.

Goal: `INCIDENT_PLAYBOOKS` defines real, distinct actions and costs per kind.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Table | `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:40`); `IncidentKind` is its key union (`:158`) | source-verified |
| Per-kind fields | label, `actions[]` (id + cost), `deadlineDays`, `lossPerDayCents` | source-verified |
| Action count | `MAX_INCIDENT_ACTIONS` 8 (`:164`); playbook totals derived at `:185` | source-verified |
| Asset effects | `applyPlaybookAssetEffect` (`:191`) - e.g. replant consumes `REPLANT_SEED_UNITS` 100 from a seed lot (`:206-244`) and replant yield factor 0.85 | source-verified |
| Insurance link | `src/farmbench/engine/non-crop-insurance.ts:641` maps an incident kind to its playbook for cover |
| Tool schema | `respond_to_incident` publishes `incident_id` + `action` with the playbook action ids |

## Gate results

- Exposed: pass - every kind has named actions.
- Reachable: pass - action ids come from the incident's own profile.
- Executed: pass - action must exist in the profile or `VALIDATION_ERROR`.
- Effective: pass - costs are profile constants and some actions change real assets/inventory.
- Observable: pass - remaining actions are published on alerts.
- Settled/durable: pass - cost posts once per `(incident, action)` once-key.
- Repeatable: pass - a second incident has its own ids.

No findings at this stage.
