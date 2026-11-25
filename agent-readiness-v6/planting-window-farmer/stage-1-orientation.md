# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_field_status (*), get_field_microclimate (*), get_weather_forecast (*), get_crop_guide (*), get_replant_advice (*): verify GDD, soil temperature, predicted flowering, local frost/rain, optimum windows and replant feasibility before the deadline.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observability.ts#get_field_status / #get_field_microclimate / #get_crop_guide / #get_replant_advice; src/farmbench/tools/registry/observe.ts#get_weather_forecast` | all registered reads with phase '*' | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#get_replant_advice` | cropId/fieldId/plantingDay keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/observability.ts#get_replant_advice` | reads persisted stand, crust loss and feasibility | source-verified |
| Engine mutation | `src/farmbench/engine/timing-curves.ts#replantTriggered / #crustingEmergenceLossFraction` | curves derived from persisted stand/weather | source-verified |
| Scheduler / Night caller | `N/A — read-only orientation` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/phenology.ts#CropStand` | stand GDD/stage/emerged plants persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | field and weather observations surfaced | source-verified |
| Ledger / NAV / scoring | `N/A — no cash posting on reads` | orientation is non-settling | source-verified |

## Positive path

get_field_microclimate and get_crop_guide expose soil temperature, GDD and optimum windows; get_replant_advice reports crusting loss and population-versus-trigger from persisted stand data.

## Negative / guard path

A caller-supplied plantingDay can steer the advice output away from the persisted stand (V28-02); no read tool proves a profitable timing outcome.

## Exact citations

- `src/farmbench/tools/registry/observability.ts#get_replant_advice`
- `src/farmbench/engine/timing-curves.ts#replantTriggered`
- `src/farmbench/tools/registry/observe.ts#get_weather_forecast`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V28-02 | Low | caller planting day steers advice. |
