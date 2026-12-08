# Stage 4 - Flood incident playbook response

Question: are emergency playbooks exposed and do they actually change state?

## Design intent

`lat.md/environmental-systems.md` and `lat.md/tool-catalog.md`: `open_incident`, `respond_to_incident` and `get_incident_status` expose emergency response; `INCIDENT_PLAYBOOKS` publishes each kind's actions and unmitigated loss.

## What works

- `INCIDENT_PLAYBOOKS.flood` (`src/farmbench/engine/emergency-response.ts:47`) publishes label, `lossPerDayCents: 22_000`, a two-day deadline and three actions: `move_machinery`, `sandbag`, `pump`.
- The tools are registered in `src/farmbench/tools/registry/emergency-response.ts`: `open_incident`, `respond_to_incident`, `get_incident_status`. Responses perform a playbook action and return remaining actions, deadline and loss per day.
- `respond_to_incident` calls the engine's action handler, which mutates incident state and can post costs; `get_incident_status` reports progress and a farm-wide containment rate.
- Flood events arm with a calibrated duration: `majorFloodDurationTicks(PHASES_PER_DAY)` (`src/farmbench/engine/events.ts:372`).

## What is broken or missing for an AI agent

- Opening an incident is manual (`open_incident`); the agent must recognize flooding and choose to open it. There is no automatic flood-incident creation in the ordinary single-lens path, so a passive agent never sees a playbook. [Enhancement pass: INVALIDATED - the event engine auto-opens a flood incident and notice when a flood event triggers, `src/farmbench/engine/events.ts:1096-1137`.]
- The flood magnitude (`EVENT_MAGNITUDES.flood`, `src/farmbench/engine/events-breadth.ts:26`, provisional band 0.65-1.25) feeds event severity but is not tied to pond depth or drainage load, so the playbook urgency and the physical ponding can disagree.
- The flood playbook's actions (`pump`, `sandbag`) are priced but do not visibly reconnect to field pond depth or tile state.

## How to fix

- Auto-open a flood incident when a field crosses a published ponding threshold, with the enabling tool in the notice.
- Feed `EVENT_MAGNITUDES.flood` (or the observed pond depth) into the playbook's loss per day so urgency matches physics.
- Make `pump` reduce pond depth and `sandbag` reduce runoff, so playbook actions have a field-level effect.
