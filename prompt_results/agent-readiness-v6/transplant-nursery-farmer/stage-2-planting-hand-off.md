# Stage 2 - Planting hand-off

Goal: `useTransplantBatch` consumes a real batch into `createPlantingWorkOrder`, which binds resources or queues without silently substituting direct seed.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `plant_transplants` and `plant_field` registered | committed-artifact |
| Reachable | pass | batch must be ready and unexpired, field unoccupied and crop supported | source-verified (`src/farmbench/engine/transplants.ts:440-475`) |
| Executed | pass | a bound order retains a batch snapshot and record-cap slot until settlement; cancellation before a stand is planted restores the same batch | committed-artifact |
| Effective | pass | no second seed lot is charged; work order binds or queues with an activation hint | committed-artifact |
| Observable / recoverable | pass | `TRANSPLANT_NOT_READY` names `manage_greenhouse action=climate`; `TRANSPLANT_EXPIRED` names `raise_transplants` | source-verified |
| Settled / durable | pass | one-time consumption after binding | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/transplants.ts#useTransplantBatch` (440); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`.

## Findings

None for the hand-off itself; the missing health guard is reported under stage 3.
