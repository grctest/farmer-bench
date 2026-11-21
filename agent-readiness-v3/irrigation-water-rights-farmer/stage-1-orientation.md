# Stage 1 — Orientation

The agent must see rights, well flow, annual cap, and last-irrigation state before spending water (`prompts/27-irrigation-water-rights-farmer.md` section 3.1; `lat.md/land-water#Water rights` and `lat.md/finance#Obligations, tax, and bankruptcy`).

## Intended behavior

`lat.md/crops#Crops and soil` and `lat.md/observability`-style reads ground the agent in field soil water and the payable wall. `lat.md/tool-catalog#Tool catalog#Observation and memory` assigns observation reads to `[[src/farmbench/tools/registry/observe.ts#observeToolEntries]]` and observability reads to `[[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]]`. `lat.md/agent-readiness#Agent readiness audits` says `[[src/farmbench/engine/observe.ts#buildObservation]]` publishes labelled opportunities/deadlines.

## What works now (seed 1)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, line 91) returns live per-field acres, trafficable, soilWaterMm, soilTempC, GDD, crop/stage, zone counts, prescriptions and a sensor-coverage note. Probe (day 1): `{"fieldId":"F-001","acres":40,"trafficable":true,"soilWaterMm":140,"soilTempC":10,"gddAccrued":0,"crop":null,"zoneCount":0,...}`.
- `get_climate` returns the active regime/history/definition (empty on day 1 of seed 1, `regime:null`), served by `[[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]]`.
- `get_upcoming_obligations` returns the horizon-sorted payable wall; probe day 1: lease rent `450000` cents due day 1, via `[[src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems]]` (reconfirmed in `lat.md/finance:35`).
- A dedicated `get_water_status` (`src/farmbench/tools/registry/water.ts#waterToolEntries`, line 37) returns `water.rights`, `water.wells`, `water.irrigationEvents`. After the first irrigation the probe showed a right with `usedMl`, a well with `capacityLpm`, and an irrigation event carrying `day` - i.e. annual cap, well flow and last-irrigation state are all visible, just via this separate tool rather than the three stage-1 tools.

## What is broken or missing now

- **Rights / well / cap / last-irrigation are not on the stage-1 tools.** `get_field_status` rows (observability.ts:158-192) carry soil water but no `rights`, `wellCapacityMm`, `annualLimitMl`, or `lastIrrigationDay`. `buildObservation` field rows (`src/farmbench/engine/observe.ts:648-683`) likewise expose only `soilWaterMm`. An agent that only calls the stage-1 tools sees soil moisture but cannot know the cap or well flow until it separately calls `get_water_status`.
- **No irrigation advice on the field read.** `irrigationWindowAdvice` exists (`src/farmbench/engine/water-rights.ts:449`) and is surfaced only by `scout_field` (`src/farmbench/tools/registry/field-work.ts:650`), which requires a standing crop and pays a scouting fee. It is not on `get_field_status`.
- **Winterisation deadline is not a published deadline.** `namedDeadlines` (`src/farmbench/engine/observe.ts:1608-1810`) has no entry for `WINTERISATION_DEADLINE_DAY`; only `waterOpsAlerts` (frozen-water/frost-arm alerts, wired at observe.ts:935) reaches the observation. See IW-06 and stage 5.

## Exact fixes

1. Add `rightsBalanceMl`, `annualLimitMl`, `wellCapacityLpm`, and `lastIrrigationDay` to the `get_field_status` row builder in `src/farmbench/tools/registry/observability.ts#getFieldStatus` (after line 191), derived from `state.water.rights/wells` keyed to `WR-${field.id}` / `WELL-${field.id}`.
2. Fold `irrigationWindowAdvice(field.cropStand?.cropId, field.cropStand?.stage)` into the same row (import from `src/farmbench/engine/water-rights.ts`) so timing advice is free and visible before `scout_field`.
3. Add a named deadline in `src/farmbench/engine/observe.ts#namedDeadlines` using `WINTERISATION_DEADLINE_DAY` with `enablingTool: 'winterise_irrigation'`, emitted for every field with `hasIrrigationSystem(...) === true`. This must land together with the IW-01 fix or it advertises an unreachable action.
