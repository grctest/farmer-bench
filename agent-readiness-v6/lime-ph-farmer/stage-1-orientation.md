# Stage 1: Orientation — lime-ph-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_field_status` (`*`), `get_soil_report`/`get_soil_status` (`*`) and `get_nutrient_status` (`*`): pH, soil class, nutrient pools, lime status/history and sufficiency; stale-lime and pH reads must come from persisted field state.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`, `get_soil_status`, `get_nutrient_status` in `observabilityToolEntries` (`*`); `get_soil_report` in `observeToolEntries` (`*`) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`/`field_id` and zone keys; read-only | source-verified |
| Dispatcher validation | Closed schema; unknown field returns a typed rejection | source-verified |
| Handler | Field/soil/nutrient rows publish `soil.ph`, class, pools, `field.lime` and grading factors | source-verified |
| Engine mutation | None | source-verified |
| Scheduler / Night caller | Reads consume persisted soil state; Night soil passes mutate `field.lime` separately | source-verified |
| Persisted state / invariants | `field.soil`, `field.lime`, `field.soilTests` persist; `assertSoilState`/`assertStateInvariants` guard pools | source-verified |
| Observation / alert | `buildObservation` publishes pH/lime and enabling tools | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent reads current pH, soil class and nutrient pools, then decides whether a soil test or lime application is justified.

## Negative / guard path

Missing field id is rejected; a stale-lime signal cannot appear within a single horizon because the staleness window is three seasons (H-58-1), so orientation can never show stale lime in the persona run.

## Exact source citations

- src/farmbench/tools/registry/observability.ts#observabilityToolEntries#get_field_status#get_soil_status#get_nutrient_status
- src/farmbench/tools/registry/observe.ts#get_soil_report
- src/farmbench/engine/soil.ts#SoilState#nutrientSufficiency#phQualityFactor
- src/farmbench/engine/soil-grading.ts#limeStaleStatus#LIME_STALE_SEASONS

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **H-58-1 (High)** — stale-lime state is unreachable inside the horizon; detailed in stage 7.
