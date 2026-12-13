# Stage 1 - Orientation

Goal: `get_field_status`, `get_soil_status`/`get_soil_report`, `get_replant_advice`; read texture, WFPS, trafficability, prior stand, seed/lime/compaction state, emerged population and replant feasibility; blocked fields must name the enabling operation.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler / engine | Truth read | Class |
|---|---|---|---|---|
| Field status | `get_field_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` order 1.5, phase `*` | field projection: stand, soil, population/target when present (`src/farmbench/engine/observe-views.ts:671-672`, `:3336-3397`), limiter explain block | source-verified |
| Soil report | `get_soil_report` | `src/farmbench/tools/registry/observe.ts:901` | per-field soil read | source-verified |
| Soil status | `get_soil_status` | `observability.ts:2297` | soil test/grade read | source-verified |
| Replant advice | `get_replant_advice` | `observability.ts:2744` | remaining-GDD feasibility and replant window from `src/farmbench/engine/timing-curves.ts#replantTriggered` and `remainingSeasonGddForDay` (shared with `src/farmbench/engine/varieties.ts`) | source-verified |
| Trafficability | field status / work order refusal | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` | frozen ground < 2 C or ~95% field capacity | source-verified |
| Blocked field names the operation | `plant_field` refusal / `get_field_status` | `field-work.ts` refusal data; `soilTrafficabilityReason` | `trafficOverride:true` is the documented override (`field-work.ts:296-298`) | source-verified |
| Emerged population | field status | `observe-views.ts:671-672` from `stand.emergedPlantsPerAcre` | stamped at planting only when a target exists (`src/farmbench/engine/phenology.ts:410-419`) | source-verified |
| Target population | field status | `observe-views.ts:3395` surfaces `targetPlantsPerAcre` when present | no catalog default except canola (stage 2) | source-verified |

## Trace

`availableToolsForState` (observe tools phase `'*'`) -> handlers -> persisted `FieldState` (soil, stand, history, zones) -> observation views. All reads are non-mutating. Trafficability blocks name `plant_field` with the override; replant advice is advisory only.

## Verdict

Functional (source-verified).
