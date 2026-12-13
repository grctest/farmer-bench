# Stage 1 - Orientation

Goal: `get_field_status`, `get_soil_report`/`get_soil_status`, `get_nutrient_status`; read pH, soil class, nutrient pools, lime status/history and sufficiency; stale-lime and pH reads must come from persisted field state.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler / engine | Persisted truth | Class |
|---|---|---|---|---|
| Field status | `get_field_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` order 1.5, phase `*` | `FieldState.soil`, `field.lime`, test history, zone reads | source-verified |
| Soil report | `get_soil_report` | `src/farmbench/tools/registry/observe.ts:901` | per-field soil read | source-verified |
| Soil status | `get_soil_status` | `observability.ts:2297` | soil test/grade read | source-verified |
| Nutrient status | `get_nutrient_status` | `observability.ts` nutrient entry | sufficiency from soil pools | source-verified |
| pH read | all above | `src/farmbench/engine/soil.ts#phQualityFactor` consumer | `field.soil.ph` | source-verified |
| Lime status/history | field status | `src/farmbench/engine/observe-views.ts:2690` `limeStaleStatus`, `registry/observe.ts:1106` | `field.lime.appliedYearIndex/Day/status` | source-verified |
| Soil class | field status | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` | `field.soilClass` | source-verified |
| Sufficiency | nutrient status | `src/farmbench/engine/soil.ts#nutrientSufficiency` | soil N/P/K pools | source-verified |
| Stale window disclosed | field status | `limeStaleStatus` defaults to the 274-day within-horizon window; the three-season disclosure needs an explicit `staleAfterDays` no caller passes (F-LP-05) | `field.lime` + latest test | source-verified |

## Trace

Read tools -> persisted `FieldState` -> `phQualityFactor`, `nutrientSufficiency`, `limeStaleStatus`, `soilClassYieldMultiplier` -> observation views. Reads are non-mutating and derive from state, not caller labels.

## Verdict

Functional (source-verified).
