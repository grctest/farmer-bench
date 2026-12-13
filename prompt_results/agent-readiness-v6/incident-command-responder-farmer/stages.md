# Incident-command stages 1-5

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not
re-probed.

Public surface: `emergencyResponseToolEntries` (`src/farmbench/tools/registry/emergency-response.ts:19`)
registers `open_incident`, `respond_to_incident` (`M/A/E`) and `get_incident_status` (`*`,
read-only). Dispatch goes through `normalizeToolArgKeys` -> `validateToolArgs` -> `invokeTool`
(`src/farmbench/tools/registry-types.ts:358`, `src/farmbench/runner/dispatcher.ts:1283,1472`).
Engine owner: `src/farmbench/engine/emergency-response.ts`.

## Stage 1: Trigger

- **Tool:** `open_incident` with `kind`/`incidentKind`; kind is closed by `isIncidentKind`
  (`registry/emergency-response.ts:31-34`, `engine/emergency-response.ts:169-171`). Event-driven
  incidents can also carry an `IncidentDescriptor` (`eventId`, `severity`, `deadlineTick`,
  engine 320-325, 357-387).
- **Verified:** a caller cannot invent an undocumented kind (`UNKNOWN_ID`); the tool is the public
  trigger and does not require a pre-existing event.
- **Matrix:** Exposed pass; Reachable pass; Executed pass (notice + persisted incident);
  Observable pass (`deadlineDay`, `lossPerDayCents`, `enablingTool: respond_to_incident`).

## Stage 2: Playbook

- **Verified:** `INCIDENT_PLAYBOOKS` defines eight kinds with distinct action ids and costs
  (engine 36-151), e.g. barn_fire evacuate/call_fire_service/isolate_power (4000/2000/1500c) versus
  chemical_spill contain/notify/clean_up (2800/600/3600c).
- **Matrix:** Effective pass (real, distinct actions and costs; escalated actions cost 1.5x,
  engine 441-442).

## Stage 3: Response

- **Tool:** `respond_to_incident` with `incidentId`/`incident_id` and `action`.
- **Verified:** `respondToIncident` (engine 425-530) rejects unknown incident/action, repeats
  (`PRECONDITION_FAILED`, 443-445), the 8-action cap (446-448) and insufficient cash (449-451);
  each accepted action posts repairs/cash (468-484) and recomputes `remainingActions` from persisted
  records (282-291, 510).
- **Matrix:** Executed pass; Settled pass (one posting per action).

## Stage 4: Containment

- **Verified:** `incidentContainmentFraction` bounds loss reduction at 75%
  (engine 174-181, applied 606-609); `advanceIncidentsNight` (556-650) charges once per deadline key
  (`lossDeadlineKeys`, 597-604, 634-637), caps at `MAX_UNMITIGATED_LOSSES = 4` (162, 595-596) and
  applies a bounded compound factor from active events (565-576). Contained incidents stop charging
  (584-586). Loss postings are losses/cash (610-626).
- **Matrix:** Effective pass (real ledger loss); Observable pass (`incidentAlerts` lists remaining
  actions and status, 653-679); Recoverable pass (responding reduces or ends the loss).

## Stage 5: Evidence

- **Verified:** `scoreEventResponse` is called only when severity is known
  (`registry/emergency-response.ts:66-93`); otherwise the payload says
  `responseBasis: 'ADVISORY_ONLY'`. The score never posts cash or mutates state - the only state
  mutations are the action ledger posting and `applyPlaybookAssetEffect` (engine 184-280).
- **Advisory-only disclosure:** confirmed.
- **Matrix:** Observable pass; Effective n/a (explicitly advisory).
