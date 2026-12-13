# Stage 3 - Incident open: does a flood open a real incident automatically?

## What works (source-verified)

- A triggered flood event maps to incident kind `flood` and calls
  `openIncident(base, 'flood', clock, seed, { eventId, severity, deadlineTick })` inside
  `createEventSystem` (`src/farmbench/engine/events.ts#createEventSystem`). The incident state is
  persisted in `state.extendedSystems.incidents` (`IncidentState` in
  `src/farmbench/engine/emergency-response.ts`).
- `openIncident` writes a high-severity notice `INCIDENT_FLOOD` and returns
  `remainingActions` (move_machinery, sandbag, pump), `deadlineDay`, `lossPerDayCents` and
  `enablingTool: respond_to_incident`; the event loop adds a second handoff notice
  `INCIDENT_FLOOD_OPENED` with the same enabling tool.
- The playbook is published data: `INCIDENT_PLAYBOOKS.flood` = 22,000c/day loss, 2-day deadline,
  three priced actions (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`).
- The public `open_incident` tool also lets an agent report a flood manually (phase M/A/E) with
  `kind`/`incidentKind` (`src/farmbench/tools/registry/emergency-response.ts`).

## What is broken or missing

- **Silent cap.** `MAX_INCIDENTS = 12` and incidents are never pruned. When the list is full,
  `openIncident` returns `RECORD_CAP_EXCEEDED` and the event loop does `if (!opened.ok) continue;`
  - no incident, no notice, no exposure. The agent is never told a flood happened without an
  incident. Multi-year runs and doubled-shock scenarios are the likely triggers.
- **Duplicate ids from the public tool.** The incident id is
  `INC-${yearIndex}-${day}-${floor(uniform(seed,'events',day,'incident:kind')*1e6)}`, so calling
  `open_incident` twice for the same kind on the same day mints two incidents with the same id.
  `respondToIncident` then always resolves the first (`findIndex`), and the loss once-key
  (`incidentLossOnceKey(id, deadlineKey)`) is shared, so the twin can never post its own loss.
- **No location.** The incident carries no field/yard id, so later asset effects cannot be scoped
  (see Stage 4/6).
- The descriptor `deadlineTick` is persisted but never used for grading (Stage 5).

## How to fix

1. Prune or archive `contained` incidents (or raise the cap) and surface a notice plus an
   `enablingTool` when opening fails; never swallow `RECORD_CAP_EXCEEDED`.
2. Make the id collision-proof (append `incidents.length` or a stable sequence) and reject a
   duplicate open for the same kind/day in the tool.
3. Carry a location (field id or asset ids) on `IncidentDescriptor` and `IncidentState` so
   mitigation and exposure can be scoped.
4. Grade against `deadlineTick` (Stage 5).
