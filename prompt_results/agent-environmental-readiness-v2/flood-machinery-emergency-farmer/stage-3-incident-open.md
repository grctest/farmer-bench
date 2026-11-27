# Stage 3 — Incident open

**Question:** does a flood open a real incident automatically (`openIncident`, `INCIDENT_PLAYBOOKS`)?

## What works

- `openIncident` (`src/farmbench/engine/emergency-response.ts:265-315`) writes a real `IncidentState` to `extendedSystems.incidents` plus a `INCIDENT_FLOOD` notice, and returns `remainingActions`, `deadlineDay`, `lossPerDayCents` and `enablingTool: 'respond_to_incident'`.
- The event system now calls it on onset: `events.ts:474-503` maps `eventId === 'flood'` to incident kind `flood`, deduplicates by a per-day handoff notice id, and emits an explicit `INCIDENT_FLOOD_OPENED` notice naming `respond_to_incident`. Power-outage storms get the same handoff. This directly fixes the prior audit's top finding.
- The `open_incident` tool is registered and schema-exposed (`tools/registry/emergency-response.ts:18-41`); the incident seam is bounded (`MAX_INCIDENTS = 12`, `emergency-response.ts:150`) and invariant-checked.

## What is broken / missing for an agent

- Manual `open_incident flood` is **not gated on an actual flood** (`registry/emergency-response.ts:28-40` calls `openIncident` with no precondition). An agent can fabricate an incident, and because nightly asset exposure requires an *active* flood plus an open incident (`events.ts:540-553`), a fabricated incident during a real flood is harmless but a fabricated one outside a flood only creates a notice and an eventual flat loss — reporting fidelity is not enforced.
- The handoff is deduped by day (`NOTICE-INCIDENT-FLOOD-<year>-<day>`, `events.ts:483`), so two floods opening on the same day share one incident; acceptable but not documented.

## How to fix

Reject manual `open_incident` for hazard kinds when no matching event is active/recent, with a domain `PRECONDITION_FAILED` carrying `enablingTool: 'get_incident_status'`; keep auto-open as the authoritative path. Add a seeded assertion that exactly one flood incident exists after flood onset on seed 1.

**Docs:** `lat.md/runner-scripts#Emergency response playbooks`, `lat.md/events-markets.md#Events`.
