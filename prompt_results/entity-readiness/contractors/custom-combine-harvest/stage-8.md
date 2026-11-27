# Stage 8 — Interaction with fields, herds, machines and staff

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Booking consumes a real `fieldId`, phase M/A/E | `machinery.ts:2016-2017,2089-2095,2009` | source-verified | Present |
| Harvest changes only that field's stand/inventory | `machinery.ts:2700,2719-2726`; `crop-completion.ts:2685-2739` | source-verified | Present |
| Crew-days substitute without double-counting owned labour | `machinery.ts:2955-2957,3041-3043` (`fuelCents:0, wearHours:0, machineId:null`) | source-verified | Present |
| Nearby herds/hives not spuriously damaged | no herd/apiary mutation in the contractor harvest branch | source-verified | No path found |

## Trace
The synthetic order carries `fieldId: field.id` and `acres: field.acres` (`machinery.ts:2700-2701`); `applyCropWorkOrderCompletion` indexes `state.fields` by that id (`crop-completion.ts:2685-2694`) and writes only the matched field. The hired job adds a `workOrders` row with `machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'` (`2958-2996`) and deliberately reports zero owned-machine wear/fuel (`3041-3043`), so it stays separate from owned-machine and operator work orders. If a caller supplies a header, it is catalog-checked against the standing crop (`2619-2656`). No herd or apiary state is written in the harvest branch.

## Verdict
**Partially functional** — field isolation and no double-counting are source-verified; the catalogless no-op (CH-02) remains.
