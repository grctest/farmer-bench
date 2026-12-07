# Stage 5 - Playbooks

Are incident playbooks reachable and do they produce real response actions?

## What works

- `INCIDENT_PLAYBOOKS` publishes actions, per-day unmitigated loss and
  deadlines for eight kinds including flood, hail, wind, power_outage and
  replant_squeeze (`src/farmbench/engine/emergency-response.ts:36-151`).
- `open_incident`, `respond_to_incident` and `get_incident_status` are real
  tools (`src/farmbench/tools/registry/emergency-response.ts:19-118`).
- Playbook actions mutate state: `applyPlaybookAssetEffect` orders seed,
  replants a failed stand, and protects assets
  (`emergency-response.ts:184-249`), and daily loss is priced from containment
  and the compound factor (`:565-608`).
- Campaign events auto-open incidents (`src/farmbench/engine/events.ts:1065`,
  `:1133`).

## What is broken or missing

- Playbook actions are mostly generic (`scout_stand`, `file_claim`) and do not
  target the specific campaign stage that opened the incident; the same hail
  playbook runs whether the hazard is a campaign step or a natural event.
- The response score is advisory when the incident has no linked event
  (`tool registry emergency-response.ts:72-92`), so an agent can spend money on
  actions with no settlement consequence.
- `open_incident` is agent-initiated for kinds that also auto-open, so duplicate
  incidents for one event are possible; there is no de-dup shown in the tool.

## Fix

- Link campaign-step incidents to their event id so response scoring is always
  event-backed.
- Add an idempotency key so one event cannot open two incidents.
