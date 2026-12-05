# 113 — Findings and fixes (ranked)

Runtime NOT re-probed. Regressions are **proposed** (not run).

## INC-01 — High: lifetime 12-incident cap with no pruning/archive

- **Evidence (source-verified):** `MAX_INCIDENTS=12`
  (`engine/emergency-response.ts:157`); `openIncident` rejects at
  `incidents.length >= 12` regardless of status (`:367-369`), returning bare
  `RECORD_CAP_EXCEEDED` (no `enablingTool`). Nothing ever removes or archives
  incidents: Night maps in place (`:579-639`), status tool returns all
  (`registry/emergency-response.ts:111`), invariant rejects >12
  (`invariants-extra.ts:1845`). Auto-open failure is silent
  (`events.ts:1122` `continue`). Over a 365-day season with catalogue events
  auto-opening flood/fire/hail/wind/outage/replant incidents, the cap is a
  **lifetime** budget, after which the whole persona strategy stops existing.
  `incidentContainmentRate` denominator also freezes at the retained set.
- **Exact fix:** in `engine/emergency-response.ts#openIncident`, count only
  open/escalated incidents against the cap and archive contained incidents
  older than e.g. 30 days into persisted counters
  (`containedTotal`, `incidentTotal`) on `IncidentState`'s parent seam;
  make `incidentContainmentRate` read counters + live records. Mirror in
  `assertIncidentState` (`invariants-extra.ts:1842`) and add an
  `enablingTool` (`get_incident_status`) to the cap rejection in
  `tools/registry/emergency-response.ts:40`.
- **Proposed + regression:** 12 contained incidents across a season →
  13th opens normally; `containmentPct` still reflects all 13.
- **Proposed − regression:** 12 simultaneously *open* incidents → 13th open
  rejected `RECORD_CAP_EXCEEDED` with `enablingTool` present, state unchanged.

## INC-02 — Medium: duplicate incident id (same kind + day)

- **Evidence (source-verified):** id draw
  `uniform(seed,'events',clock.day,'incident:<kind>',0)` depends only on
  seed/day/kind (`emergency-response.ts:370-371`); id =
  `INC-<year>-<day>-<draw>`. A second `open_incident` of the same kind on the
  same day (by the agent, or manual after auto-open) reproduces the identical
  id. `assertIncidentState` requires unique ids
  (`invariants-extra.ts:1852`); the dispatcher converts the post-handler
  invariant throw into a generic `VALIDATION_ERROR/INVARIANT_VIOLATION`
  rejection (`runner/dispatcher.ts:1673-1689`) — the agent gets no
  incident-specific recovery, and a direct (non-dispatcher) call path would
  carry invariant-invalid state. `respondToIncident` also resolves by
  `findIndex` (`:432`), so duplicates would alias the first match.
- **Exact fix:** include a monotonic per-incident sequence in the draw key
  (e.g. `` `incident:${kind}:${incidents.length}` `` or a persisted counter)
  in `openIncident`, and/or pre-check `incidents.some(id)` → return
  `PRECONDITION_FAILED` with the existing incident id + `enablingTool:
  'get_incident_status'`. Apply the same dedupe in the auto-open handoff
  (`events.ts:1113-1121`) by kind+day, not only by notice id.
- **Proposed + regression:** open barn_fire, contain it, open barn_fire again
  same day → two distinct ids, each respondable independently.
- **Proposed − regression:** force the old draw collision → second open
  rejected specifically (no `INVARIANT_VIOLATION` envelope), first incident
  untouched.

## INC-03 — Medium: caller-invented incidents and precondition-free effects

- **Evidence (source-verified):** `open_incident` requires only a valid kind
  string (`registry/emergency-response.ts:31-37`); `openIncident` applies no
  event/asset/stand predicate (`emergency-response.ts:357-369`). Effects an
  agent can buy without any hazard: flood flags on **all** machines/structures
  (`:250-269`), cold-store flag on all structures (`:270-278`), replant seed
  lot minted with crop fallback `'corn'` and `replant_field` charged with no
  failed stand (`:190-249`). The standing infrastructure prep path is
  asset-selective and horizon-stamped (`infrastructure-assets.ts:1569-1634`).
- **Exact fix:** gate `open_incident` (registry handler) per kind on persisted
  state — matching active catalogue event, machine/structure fire stamp,
  `stage==='failed'` stand for replant_squeeze, grid-outage state for
  power_outage, open incident of same kind absent — returning
  `PRECONDITION_FAILED` with the specific missing precondition. Scope
  `applyPlaybookAssetEffect` flood/cold-chain stamps to assets named by the
  linked event (or the incident's affected systems) instead of the whole
  fleet, and make `order_seed`/`replant_field` no-op-without-charge when no
  failed stand exists.
- **Proposed + regression:** active flood event → manual/auto flood incident,
  `move_machinery` stamps exposed machines only, flood exposure skips them.
- **Proposed − regression:** `open_incident {kind:'barn_fire'}` on a quiet day
  → rejected, no incident, no notice, cash unchanged; replant actions with no
  failed stand → rejected/not charged.

## INC-04 — Medium: deadline origin, deadlineTick ignored, escalated reset

- **Evidence (source-verified):** (a) response result
  `deadlineDay = clock.day + deadlineDays` (`emergency-response.ts:511`) vs
  correct `openedDay + deadlineDays` in alerts/observation (`:676`,
  `observe-views.ts:1643`); (b) Night loss uses opened-day + playbook
  `deadlineDays` only (`:581-601`) — the descriptor `deadlineTick`
  (`events.ts:1120`) is stored/disclosed but never consumed by the loss pass;
  (c) non-contained late action resets status `escalated → 'open'`
  (`:461-467`), so the 1.5× late premium (`:442`) applies only to the first
  action after each escalation night.
- **Exact fix:** in `respondToIncident` return
  `deadlineDay: incident.openedDay + profile.deadlineDays` (and surface
  `deadlineTick` when present); in `advanceIncidentsNight` treat
  `deadlineTick` as the first-loss threshold when present
  (`elapsedTicks > deadlineTick` ⇒ overdue), falling back to playbook days;
  preserve `escalated` status for non-contained late responses
  (`status: contained ? 'contained' : (late ? 'escalated' : 'open')`).
- **Proposed + regression:** open day 10 (1d deadline), act day 12 → result
  `deadlineDay: 11`; two late actions both charge 1.5×.
- **Proposed − regression:** auto-opened incident with `deadlineTick` 6 days
  out → no loss posts before that tick even though playbook deadline is 1d;
  status stays `escalated` after a partial late action.

## INC-05 — Low: one name, two `responseScore` meanings; score is severity×contained

- **Evidence (source-verified):** tool result score =
  `scoreEventResponse` severity base ×(1 or 0.6) (`events.ts:1380-1392`,
  registry `:72-92`) with `responseBasis:'event'`; observation score =
  completion % (`observe-views.ts:1646`). Neither writes state. Manual path
  is honestly labelled `ADVISORY_ONLY` (`registry:90`); linked path is not.
- **Exact fix:** rename tool-result field to `eventSeverityScore` (or reuse
  the observation definition), always emit
  `responseBasis:'ADVISORY_ONLY'` alongside any score, and add the timing
  input the name implies (responded-before-deadline boolean from
  `respondedByTick` vs deadline) if a grade is kept. Fix the observation
  `activeHazardCount` double count (`observe-views.ts:1612-1614`) by using
  `events.ts:1395#activeHazardCount` semantics for the event half.
- **Proposed + regression:** linked incident fully contained → result carries
  advisory label + completion-based score consistent with observation.
- **Proposed − regression:** monitored (partial) high-severity action →
  score no longer exceeds the mitigated low-severity score under the same
  field name; manual incident still `ADVISORY_ONLY` with no score.
