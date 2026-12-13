# Stage 4 - Tending

Question: do scouting, pest/disease pressure, label/REI gates, weather windows, water ops, tillage, termination, cover crops and amendments each mutate soil/crop state, with blocked work recoverable rather than paid and forgotten?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Scout | `scout_field` | direct action, owner-time cost | `src/farmbench/tools/registry/field-work.ts:698-800` | source-verified (registration) |
| Soil test | `soil_test` | $15/composite, 1-3 business-day result, worker binding | `field-work.ts:1032-1140` | source-verified |
| Water ops | `manage_water_ops` | water operations registry | `src/farmbench/tools/registry/water-operations.ts:89` | source-verified (registration) |
| Tillage system | `set_tillage_system` | field-work | `field-work.ts:1692` | source-verified (registration) |
| Terminate | `terminate_crop` | field-work | `field-work.ts:575` | source-verified (registration) |
| Spray gates | engine | label, REI, weather window | `src/farmbench/engine/agronomy-spray-efficacy.ts`; `application-constraints.ts` | source-verified (symbols) |
| Weather window | scheduler | `workWindowGateForOrder` | `src/farmbench/engine/labor-system.ts:590-600` | source-verified |
| Nutrient settlement | engine | `applyFieldOperationCompletion` | `src/farmbench/engine/crop-operations.ts`; `coop-system.ts:879` | source-verified |
| Cover/rotation memory | engine | rotation memory | `src/farmbench/engine/crop-quality.ts` | source-verified (symbol) |

## What works

- `soil_test` is a real direct action: it validates the field/zone, requires the run seed, prices the composite, derives sampling reliability from state (caller conditions are echoed), and binds an optional worker's hours/shift cap.
- Scheduler work windows gate field orders, and completion of field operations goes through the shared `applyFieldOperationCompletion` that settles nutrients.
- Tillage, termination and water operations are separate registered tools, so each accepted operation is its own state mutation.

## What is broken or missing

- **Scouting, spray label/REI, water ops, tillage and termination handlers were verified as registered, not traced into their state mutations**; whether each changes soil/crop state as intended is unconfirmed without a probe.
- **Blocked work recoverability** is designed in the scheduler (paused orders resume), but the specific failure of a spray at an REI/label gate was not followed to its rollback.
- **Cover crops and rotation memory** are engine symbols; their live callers were not searched exhaustively.

## Verdict for this stage

Partially verified: the direct sampling path is solid and the operation plumbing is shared; the remaining actions need a line-level trace or a probe.

## Fixes

- Add a table test per tending tool asserting one persisted state delta and no cash movement on rejection.

## Regression scenarios

- Positive: a soil test charges the fee once and returns seeded results after the lab delay.
- Negative: a spray inside the REI or outside the label is rejected without charging or changing the stand.
