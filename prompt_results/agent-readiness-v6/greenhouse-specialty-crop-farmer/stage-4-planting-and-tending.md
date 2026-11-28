# Stage 4 — Planting and tending — greenhouse farmer

**Verdict: Partially functional. Evidence: source-verified.**

`plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials` and spray work orders must apply label/REI and weather windows without leaking hidden pest pressure through noisy sticky cards.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials`, spray work orders | `registry/greenhouse.ts`, `registry/field-work.ts`, `registry/precision-agronomy.ts` | registered groups | source-verified |
| Beneficials | `engine/beneficials.ts` | consumes beneficial input lot; changes live pest/yield factor | source-verified |
| Disease factor | `engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay`, `observe-views.ts:1943` | state-derived pressure projected alongside sticky cards | source-verified |
| Sticky noise | `engine/greenhouse-climate.ts#scoutGreenhouse` | bounded, noisy counts | not labelled advisory (GRH-03) | source-verified |
| Labels / weather | `engine/application-constraints.ts`, `engine/agronomy-field-weather.ts` | label/REI and window gates | blocked work recoverable | source-verified |

## Trace

- **Exposed / reachable:** all actions registered; beneficials require compatible lot and cash.
- **Executed / effective:** biologicals change live pressure/yield factors; spray gates enforce label/REI and weather.
- **Observable / recoverable:** alerts name enabling tools; state disease factor published.
- **Settled / durable:** charges once on bound completion; invariants hold.
- **Repeatable:** second tending cycle works.
- **Perception gap:** noisy sticky counts sit next to authoritative `diseaseFactor` without an advisory label (GRH-03).

## What works
State-derived disease factor now projected; biologicals feed real settlement economics.

## What is broken or missing
GRH-03 (Low) — advisory labelling.

## How to fix
Add `advisory: true` to sticky-card rows in `engine/observe-views.ts` and keep `diseaseFactor` as the authoritative signal.
