# Stage 8 — Evidence and settlement

## Question

Does the probe show every planted zone settling exactly once, or do mixed-field operations skip zones silently?

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines` speaks of "reproducibility evidence, not a profitability guarantee"; for this lens the evidence is the per-zone state transition. `lat.md/tools.md#Observations` (lines 19–25) says observations carry notices and work orders; `lat.md/agent-readiness.md` frames readiness as tools reaching real state mutations. The lens (prompt §3.8) asks for observable exactly-once settlement.

## What works

- **Before → after per-zone state is real and observable at the state layer.** Seed-1 multi-zone probe: before plant all zones `{cropId:null, standStatus:null, stage:null}`; after `plant_field` + 80 ticks all three `{cropId:'corn', standStatus:'active', stage:'emergence'}` with gdd 0.05/0.05/0.025 (probe4-e2e-plant `zoneStateBefore`/`zoneStateAfter`).
- **Exactly-once settlement evidence exists at the helper and state layers:** three harvest lots keyed by zone (`L-F-001-Z-01-corn` etc.), a second plant blocked by `ZONE_OCCUPIED`, a second harvest blocked by `ZONE_NOT_MATURE`, and `applyZoneDECommit` keeping inventory at one lot after a duplicate call (probe2-main, probe3-settlement).
- **Zone completion is observable** where it is emitted: three `ZONE_COMPLETE` notices in `state.notices` and three matching alerts in `buildObservation().alerts` with the full causal message (probe4-e2e-plant `stateZoneNotices`, `obsZoneAlerts`).

## What is broken or missing for an AI agent

- **The primary evidence path contradicts the docs' observability claim.** The same probe shows `obs.fields[0].zones === null` before and after (probe4-e2e-plant), and `get_zone_detail` still reports `stage:null` with no gdd/lot fields (probe2-main). The only per-zone before/after evidence is in raw `state.fields[].zones` — which is *internal* state, not the public observation. The agent can see that zone *completion events* happened but not that each zone's *crop* planted, advanced and settled.
- **Skips are silent after the call.** The `MIXED_FIELD_USE_ZONE_TOOL` notice with head-lined skipped zones exists only in the tool result (probe2-main `stage8_noticeInToolData`), with `state.notices` and `buildObservation().notices` empty for it. A mixed-field harvest that leaves an immature zone standing therefore has no persistent observability footprint: no lot, no state notice, no observation entry.
- **Settlement and coverage are conflated in the visible event.** `ZONE_COMPLETE` is emitted by `applyZoneCompletion` before the D/E settlement runs (`scheduler/index.ts:452-465` then 472), and is emitted even when `applyZoneCompletion` alone mints no lot (probe3-settlement). The observed alert says "Zone complete … coverage truth from work-order progress", not "harvest settled".

## Fix

1. Make per-zone crop state and settlement outcomes first-class observation data (stages 1/4/6 fixes), so `get_observation` alone proves each planted zone planted once, advanced and settled.
2. Persist the mixed-field skipped-zone notice into `state.notices` with a unique id (stage-3 fix) and re-surface it in `buildObservation`.
3. Add a seed-1 regression probe (this repo's probe harness) asserting: N zones → N distinct harvest lots, N `ZONE_COMPLETE` notices, zero skipped zones, and N matching per-zone observation entries; fail if any zone lacks an observation line.

## Evidence citations

Live caller chain for the evidence path: `src/farmbench/engine/scheduler/index.ts:447-479` → `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` → `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471`; observers `src/farmbench/tools/registry/observability.ts#getZoneDetail:282-403`, `src/farmbench/engine/observe-views.ts:348-407`; `--seed 1` probe fields `zoneStateBefore`, `zoneStateAfter`, `obsZoneAlerts`, `stateZoneNotices`, `obsField0Zones`, `stage8_noticeInToolData`, `stage8_noticeInState`, `stage6_lots`.
