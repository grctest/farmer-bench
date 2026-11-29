# Planting and tending — greenhouse specialty crop farmer

**Verdict: Partially functional — sticky noise unlabeled (GRH-03).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials`, spray work orders | registries live | source-verified |
| Biology | `scoutGreenhouse:410`, `greenhouseDiseaseFactor:196` | live | source-verified |
| Observation | `diseaseFactor` projected with sticky counts (`observe-views.ts:1941-1951`) | live | source-verified |
| Advisory label | sticky rows not marked advisory (`advisory` at `:1346` is bin dust risk) | GRH-03 | source-verified |
| Gates | label/REI, weather windows, coverage masks | live | source-verified |

## Trace

Biologicals change live pest/yield factors and observation projects both noisy sticky counts and authoritative disease factor, but the sticky rows are not labeled advisory (GRH-03).

## How to fix

Label sticky-card rows `advisory: true` in `observe-views.ts`.
