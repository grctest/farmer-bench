# Stage 2 — Alert sources

## Question

Which `*Alerts` feeds does the observation actually pull from, and which published feeds never reach the merged list?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects "alerts" into one observation and gives examples (work-order alerts naming `activate_work_order`, a `paused_operator` alert naming `repair_machine`, a finance alert when payables exceed cash). `lat.md/engine-support.md#Zones and spatial readers` names `buildZoneAlerts` and `zoneBriefingAlerts` as the zone-alert path. Domain docs name dozens of `*Alerts` helpers as feeding `buildObservation`: `wildlifeAlerts`, `incidentAlerts`, `farmPlanAlerts`, `communityAlerts`, `transplantAlerts`, `manureAlerts`, `lettersAlerts`, `consultationAlerts`, `securityAlerts`, `poultryAlerts`, `predationAlerts`, `forageAlerts`, and others.

## What works

`src/farmbench/engine/observe.ts` imports and merges these live feeds (all are called inside `buildObservation`):

| Feed | Source symbol | Merged at |
|---|---|---|
| Active events | `state.events` → `activeEvents` | observe.ts:886-892 |
| Work orders | `state.workOrders` → `workOrders` | observe.ts:893-919 |
| Review backlog | `criticalUnreviewed` | observe.ts:924-934 |
| Zone/pen | `zoneBriefingAlerts` ← `buildZoneAlerts` | observe.ts:935, 939 |
| Wildlife | `wildlifeAlerts` | observe.ts:940 |
| Operations log | `operationsLogAlerts` | observe.ts:941 |
| Herd health | `herdHealthAlerts` | observe.ts:942 |
| Incidents | `incidentAlerts` | observe.ts:943 |
| Perennial care/payback | `perennialBlockAlerts`, `perennialPaybackAlerts` | observe.ts:944-945 |
| Security, intercrop, species chores | `securityAlerts`, `intercropAlerts`, `speciesChoreAlerts` | observe.ts:946-948 |
| Imagery, reproduction, land, letters | `imageryAlerts`, `advancedReproductionAlerts`, `landEnterpriseAlerts`, `lettersAlerts` | observe.ts:949-952 |
| Sprayer, duties, forage, consultations | `sprayerHygieneAlerts`, `standingDutyAlerts`, `forageAlerts`, `consultationAlerts` | observe.ts:953-956 |
| Manure, poultry, apiary, predation | `manureAlerts`, `poultryAlerts`, `apiaryAlerts`, `predationAlerts` | observe.ts:957-960 |
| Work windows, greenhouse, water ops | `workWindowAlerts`, `greenhouseAlerts`, `waterOpsAlerts` | observe.ts:961-963 |
| Shop, market rhythm, harvest, herd work | `shopAlerts`, `marketRhythmAlerts`, `harvestLogisticsAlerts`, `herdWorkAlerts` | observe.ts:964-967 |
| Value-added, enterprise | `valueAddedAlerts`, `enterpriseAlerts` | observe.ts:968-969 |
| Cash-flow payable wall | `cashFlowAlerts` | observe.ts:1098-1107 (appended at 1338) |

The fan-in is broad and real: 32+ sources, each a pure reader of live state rather than a hidden-truth leak, consistent with `lat.md/state-seams.md` and `lat.md/validity.md#Independent verifiers` boundary rules.

## What is broken or missing for an AI agent

Three published alert helpers are **not** in the fan-in:

- `src/farmbench/engine/community.ts#communityAlerts:585` — complaint alerts with `enablingTool: 'respond_to_complaint'`. Grep across `src/` and `tests/` finds only the definition: **zero live callers**. A `COMMUNITY_COMPLAINT` or `SPRAY_DRIFT_COMPLAINT` therefore never appears in the merged list, although `lat.md/precision-agronomy.md#Vertebrate pests` and `lat.md/community-welfare.md#Community standing` describe complaints as standing-affecting.
- `src/farmbench/engine/transplants.ts#transplantAlerts:231` — `high` severity when a batch is past its window. Its only caller is `src/farmbench/tools/registry/greenhouse.ts:141`, which puts it inside `manage_greenhouse status`, not `Observation.alerts`.
- `src/farmbench/engine/farm-plan.ts#farmPlanAlerts:227` — an unfiled-year alert. Its only caller is `src/farmbench/tools/registry/farm-plan.ts:116`, which returns only `alerts: farmPlanAlerts(state).length`; severity and message never reach the agent. `lat.md/runner-scripts.md#Whole-farm planning and budgeting` acknowledges this as intentional ("rather than adding recurring prompt noise"), but under this prompt's standard an advisory-only record is still a finding.

## Fix

1. Add `communityAlerts(state)`, `transplantAlerts(state)`, and `farmPlanAlerts(state)` to the `allAlerts` array in `src/farmbench/engine/observe.ts#buildObservation:936`; map each helper's `enablingTool` into `AlertObservation.requires`.
2. Give `communityAlerts` a live caller test that a `SPRAY_DRIFT_COMPLAINT` notice produces a merged alert with `requires:'respond_to_complaint'`.
3. If the advisory-only behavior is kept for farm plans, remove `farmPlanAlerts` from the published engine surface or restate the deliberate omission in `lat.md/tools.md#Observations`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:885-973`, `:1098-1107`, `:1338`; `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420`; `src/farmbench/engine/community.ts#communityAlerts:585`; `src/farmbench/engine/transplants.ts#transplantAlerts:231`; `src/farmbench/engine/farm-plan.ts#farmPlanAlerts:227`; `src/farmbench/tools/registry/greenhouse.ts:141`; `src/farmbench/tools/registry/farm-plan.ts:116`; `--seed 1` probe `observeNamed`, `getObservation.keys`.
