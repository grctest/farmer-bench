# 4. Flood incident playbook response

**Question:** are emergency playbooks exposed and do they actually change state?

## Design intent

`lat.md/environmental-systems.md` and the emergency-response module declare `INCIDENT_PLAYBOOKS` with explicit actions and unmitigated loss per day. A flood event is supposed to open an incident, publish a notice, and let the agent respond (`move_machinery`, `sandbag`, `pump`) to protect real assets and reduce loss. `lat.md/land-water.md` (`#Farm security`) and the tool catalog expose the flood asset-protection path.

## What the code does

- `INCIDENT_PLAYBOOKS.flood` (`src/farmbench/engine/emergency-response.ts:40,51`) has `lossPerDayCents: 22000`, `deadlineDays: 2` and actions `move_machinery` (3,500c), `sandbag` (2,500c), `pump` (3,000c).
- The live event system maps a triggered `flood` event to a `flood` incident (`src/farmbench/engine/events.ts:1103-1136`), emitting `INCIDENT_FLOOD` and `INCIDENT_FLOOD_OPENED`.
- `respondToIncident` (`emergency-response.ts:489`) validates the action, charges the ledger once via `incidentResponseOnceKey`, records the action and marks the incident contained when all actions are done.
- `applyPlaybookAssetEffect` (`emergency-response.ts:191`) handles `flood`+`move_machinery` (stamps `floodSafe` on machines) and `flood`+`sandbag` (stamps `floodProtected` on structures). There is no `pump` branch.
- `applyFloodAssetExposure` (`src/farmbench/engine/infrastructure-assets.ts:1940`) charges unprotected assets up to 15% condition per overdue flood night; `protect_flood_assets` (`src/farmbench/tools/registry/infrastructure.ts:925`) is the separate paid protection tool.
- `advanceIncidentsNight` (`emergency-response.ts:695`) charges unmitigated loss after the deadline; containment reduces the loss to 25%.

## Runtime probe (seed 1; and seed 12 day 28 for a natural flood)

- Seed-1 manual incident: `open_incident kind=flood` returned `incidentId`, `remainingActions: ["move_machinery","sandbag","pump"]`, `deadlineDay: 3`, `lossPerDayCents: 22000`.
- `respond_to_incident move_machinery` stamped `floodSafe: true` on all 10 machines and charged 3,500c.
- `respond_to_incident sandbag` stamped `floodProtected: true` on all 6 structures and charged 2,500c.
- `respond_to_incident pump` charged 3,000c and completed containment (100%) but left field soil water and pond depth unchanged.
- Total cash delta was exactly 9,000c; a replay of `pump` was refused `PRECONDITION_FAILED`.
- `get_incident_status` surfaced the incident, alerts, remaining actions and containment percentage; `get_observation` surfaced the same alert with `enablingTool: "respond_to_incident"`.
- Natural flood replay (seed 12, day 28 night): event `EV-0-28-night-flood` (start 111, expires 123 → 12 ticks / 3 days) auto-opened `INC-0-28-425409`, emitted `EVENT_FLOOD`, `INCIDENT_FLOOD`, `INCIDENT_FLOOD_OPENED` and `FLOOD_ASSET_DAMAGE` ("18 unprotected asset(s)").

## What works

- The flood playbook is exposed, discoverable and reachable from the observation alert and `get_incident_status`.
- Costs settle once through real ledger postings and duplicate actions are refused.
- `move_machinery` and `sandbag` make genuine, persisted asset-protection state changes that `applyFloodAssetExposure` consumes.
- Unmitigated loss accrues on the Night sweep and containment reduces it.
- A natural flood auto-opens the incident and points to the next tool.

## What is broken or missing

- **`pump` is charge-only.** It neither lowers `field.drainage.pondDepthMm` nor soil water, so the third flood action is effectively a paid containment step. The prompt explicitly asks for real state mutation, not notice-only settlement.
- **An armed flood event does not auto-open a flood incident.** `arm_disaster_campaign` (the only path to the calibrated 70-tick major-flood duration) calls `armCatalogEvent` (`src/farmbench/engine/events.ts:358`), which appends the event and a notice but never runs the incident handoff loop (that loop only walks `triggered` events in the per-tick roll). The agent sees the field become untrafficable but gets no `INCIDENT_FLOOD_OPENED` handoff to the playbook.
- **Flood playbook protection is narrow.** It only stamps machines/structures; it does not protect standing crops (`lowlandYieldLoss` is not applied) and has no field-targeted action.
- `lossPerDayCents` is charged only after a deadline and is reduced by containment; if the incident is contained on the same tick it never charges, so a fast response is rewarded only by avoiding future loss — there is no explicit "fast response" credit beyond `scoreEventResponse` (advisory only).

## Fixes

1. Add a `flood`+`pump` branch to `applyPlaybookAssetEffect` in `src/farmbench/engine/emergency-response.ts` that reduces the affected field's `drainage.pondDepthMm` and/or soil water by a bounded amount, and return the affected field id in the result.
2. In `armCatalogEvent` (`src/farmbench/engine/events.ts:358`) (or in `createEventSystem` when reconciling active hazards) open the matching incident and emit the `INCIDENT_<KIND>_OPENED` handoff notice for armed events that have no incident.
3. Make the flood action cost / containment reduction visible as a settlement-facing response score rather than only an advisory `responseBasis: "ADVISORY_ONLY"`.
4. Add a per-field flood response action (e.g. open the tile outlet / pump the pond) so the playbook can target the field that actually flooded.

