# Stage 1 - Orientation

Does `buildObservation` expose stone load, rock-risk zones and machine condition before fieldwork?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Field stone load | `stoneLoad: field.stoneLoad ?? 0` | `src/farmbench/tools/registry/observability.ts:602` | source-verified |
| Fruit stone note | 0.6x dock explanation | `src/farmbench/tools/registry/observability.ts:603-609` | source-verified |
| Stone ceiling gate | work-order refusal above crop ceiling | `src/farmbench/tools/registry-work-orders.ts:519-524` | source-verified |
| Planting warning | `stone_load:...:pick_before_lifting` | `src/farmbench/tools/registry-work-order-planting.ts:337-340` | source-verified |
| Machine condition | `grounded`, `readyTick`, condition note | `src/farmbench/engine/observe-views.ts:1848-1855` | source-verified |

## Trace

Stone load is a first-class field view and gates work orders against a crop ceiling. Machine
condition/groundedness is observable. Rock-risk is expressed as the numeric stone load plus a
harvest-order refusal, not a separate zone map.

## Verdict

Fully functional.
