# Stage 1 — Orientation

**Can the agent see the seedbank, carryover and resistance state before the next pass locks in the treadmill?**

## Intended behavior

`lat.md/crops.md#Soil` describes soil as carrying weed seedbank and herbicide carryover as management history, with `advanceWeedSeedbank` and `decayHerbicideCarryover` on `src/farmbench/engine/soil.ts`. `lat.md/precision-agronomy.md#Scouting` says scouting reveals field truth with cost and bounded history, and `lat.md/tools.md#Observations` says compact agent views expose field truth without leaking internal state. `lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-domains.md#Schema fallbacks` promise that observation tools and argument schemas expose the real handler surface. A resistance-aware weed manager therefore expects `get_field_status`, `get_observation` and a weed-focused scout to surface seedbank pressure, carryover risk and same-mode resistance before committing chemistry.

## What works now

- All stage tools are exposed and dispatch with real arguments. `listTools()` reports **401** tools including `get_field_status`, `get_observation`, `get_soil_status`, `scout_field`, `scout_field_visit`, `get_scouting_history`, `spray_field`, `start_work_order`, `set_tillage_system`, `record_crop_plan` and `get_field_budget`. Generated fallback schemas merge real handler keys (`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:11`, `#COMMON_TOOL_ARG_KEYS:24`, `#fallbackArgKeysFor:148`). (WF-14, FIXED)
- `get_field_status` returns a real per-field row: acres, trafficability, soil water/temp, GDD, crop stage, blight pressure, crop quality, last four `fieldHistory` entries and zones (`src/farmbench/tools/registry/observability.ts#getFieldStatus:91`, row shape at `:158-192`). Probe on seed 1 day 1 returned all of these for F-001.
- The **paid** `scout_field_visit` with `focus:'weed'` genuinely returns a noisy seedbank read. Probe: `{focus:'weed', values:{weedPressure:0, weedSeedbank:1.056}, errorBand:{weedPressure:0.103, weedSeedbank:0.077}}` from `scoutingTruth`/`scoutingObservation` (`src/farmbench/engine/scouting.ts#scoutingTruth:52`, `#scoutingObservation:169`; handler at `src/farmbench/tools/registry/info-economy.ts:522-625`). Cost was 2,500¢ and 0.75 owner-hours.
- `buildObservation` does expose physical field-management state that matters to a weed program: `tillageSystem`, `compaction`, `residueKgHa` (`src/farmbench/engine/observe.ts#buildObservation:643`, field view `:648-682`). Probe day 1 showed `soilNitrateKgHa` and the field array.

## What is broken / missing now

- **No core orientation tool exposes the three weed state variables.** The `get_field_status` row (`observability.ts:158-192`) and `buildObservation` field view (`observe.ts:648-682`) omit `weedSeedbank`, `herbicideCarryover`, `sprayApplications`, `rei` and any per-mode resistance. `get_soil_status` reports soil class/lime/nutrients, not carryover. An agent cannot see that the seedbank saturated by day 45 or that carryover is climbing unless it buys a paid visit.
- **The free `scout_field` ignores `focus` and does not report the seedbank.** Its handler (`src/farmbench/tools/registry/field-work.ts#scout_field:439`, `:445-500`) computes `pestPressureComponents`/`fieldPestQuality` and returns only `{weeds, insects, disease, pestQuality, ...}`. Passing `focus:'weed'` in the probe still returned `weeds/insects/disease`, never `weedSeedbank`. The weed-shaped truth exists only in `scoutingTruth` (used by the paid visit).
- **No weed alert or opportunity reaches the agent.** `buildObservation` publishes a generic opportunity slice that never contained a weed/tillage entry in the probe, and there is no seedbank/carryover/resistance alert analogous to `wildlifeAlerts`/`sprayerHygieneAlerts` (`observe.ts:925`). The agent is not nudged before a third same-mode pass.
- **No crop-rotation advisory tool.** `check_rotation` is livestock-paddock-only (`src/farmbench/tools/registry/housing.ts:589-596`), so a weed manager cannot ask whether the planned rotation breaks weed pressure.

## Exact fixes

1. Add `weedStage` (`weedStageFromSeedbank`), `weedSeedbank`, `herbicideCarryover`, `sprayApplications` and `resistanceByMoa` to the `get_field_status` row (`src/farmbench/tools/registry/observability.ts:158-192`) and to the `Observation.fields` view (`src/farmbench/engine/observe.ts:648-682`), gated on field-seam presence so standard hashes stay stable.
2. Either honour `focus` in `scout_field` by calling `scoutingTruth(field, clock, focus, seed)` and returning its values/errorBand, or document that only `scout_field_visit` is the seedbank read and add an `enablingTool` notice to `buildObservation`.
3. Emit a `weed_program` alert when `weedSeedbank >= WEED_STAGE_MEDIUM_MAX` or carryover exceeds a published threshold, naming the enabling tool (`scout_field_visit`, `start_work_order`).
4. Add a crop-rotation read tool wrapping `rotationAcceptance`/`rotationDiversityIndex` (see stage 5).

## Status

WF-04 NEW (Medium), WF-14 FIXED (Low).
