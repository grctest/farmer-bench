# Stage 08 — Interaction with fields, herds, machines and staff

**Verdict: Partially functional (source-verified).**
The booking consumes a real `fieldId`, the `till` effect touches only the named
field, and contract crew-days substitute for owned machinery/operators without
double-counting. The trafficability gate disagrees with the tile-aware field read
(F-05), and no farm-herd interaction applies because the service is a field-only
operation.

## Evidence matrix

| Requirement | Public tool / action | Handler / engine | Persisted state | Observation | Source symbol | Class |
|---|---|---|---|---|---|---|
| Booking consumes a real fieldId | `hire_contractor {fieldId}` | `state.fields.find(...)`; unknown → `UNKNOWN_FIELD` | field id stored on `scheduled.supplierId` | `contractor.bookings[].fieldId` | `hire-contractor.ts` | source-verified |
| Phase M/A/E only | `hire_contractor` | tool phase `M/A/E`; dispatcher + `availableToolsForState` | — | — | `registry.ts`, dispatcher | source-verified |
| Effect only on the named field | `hire_contractor` / Night | `applyFieldOperationCompletion` uses `state.fields.findIndex(order.fieldId)` and replaces only that entry | one `state.fields[i]` | field status | `crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| No owned machine wear or fuel | `hire_contractor` | `wearHours: 0`, `fuelCents: 0`, `machineId: null`; no `applyMachineWear`/fuel ledger | machinery unchanged | returns `machineId:null` | `hire-contractor.ts` result | source-verified |
| No owned operator consumed | `hire_contractor` | synthetic immediate order has `operatorId: 'CONTRACTOR'`; booked order not bound to a worker | labour unchanged | — | `hire-contractor.ts`, `coop-system.ts` | source-verified |
| No labour double-count | `hire_contractor` | contractor completes the field pass directly / at Night; no owner hours consumed | — | `wearHours:0`, `fuelCents:0` | `hire-contractor.ts` | source-verified |
| Conservation / tillage policy respected | `hire_contractor` | `tillageSystemForbids(field,'till')`; per-system residue/compaction multipliers; failed stand cleared | field state | code | `tillage-policy.ts`, `crop-operations.ts` | source-verified |
| Distinct from tiling / plant / drill / harvest | different `service` values | `till` → `applyFieldOperationCompletion`; `tiling` → `contractorTileInstallEffect`; `plant`/`drill` immediate rejected for `plant_field`; `combine_harvest` → `applyCropWorkOrderCompletion` | ledger account per service | `effect` string | `hire-contractor.ts` | source-verified |
| Field trafficability read parity | — | daily agronomy sets `field.trafficable` (tile-aware); till gate uses `isTrafficable(field.soil)` | `field.trafficable` vs soil | observation trafficable | `agronomy.ts:1490-1501`, `hire-contractor.ts:350` | source-verified |

## Trace

1. `hire_contractor` resolves the field from persisted state and rejects an
   unknown id. For `till` it does not accept a caller-supplied tillage system: the
   field's persisted `tillageSystem` is the only authority for the conflict gate.
2. The immediate till branch builds a completed order with `machineId:'CONTRACTOR'`
   and `operatorId:'CONTRACTOR'`, calls `applyFieldOperationCompletion`, and does
   not touch `state.machinery.machines`, engine hours, fuel lots or workers.
   `applyFieldOperationCompletion` finds the field by `order.fieldId` and writes
   back that single index. The return payload explicitly reports `fuelCents: 0`,
   `wearHours: 0`, `machineId: null`.
3. The booked till branch runs at Night through `settleDueContractorBookings`.
   It does not bind a machine or operator, does not consume owner hours, and does
   not consume labour capacity via the scheduler. External crew-days are the
   substitute for an owned tractor/operator.
4. The till effect applies the field's `TillagePolicy` (conventional 0.5 residue
   retention/1.0 compaction factor; reduced 0.65/0.9; no-till is forbidden). A
   failed stand is cleared; `plowRequiredNext` is cleared; lime is incorporated.
5. The `till` service is separate from `tiling` (which installs drainage and
   credits `structures`), from `plant`/`drill` (which are rejected for immediate
   hire because they need `plant_field`), and from `combine_harvest` (which calls
   crop completion). Unit CT-04 asserts `till` never installs tile.

## Findings

- **F-05 (Medium):** the till gate's raw-soil trafficability check disagrees with
  the agronomy-maintained tile-aware `field.trafficable` flag; an agent can see a
  field advertised as trafficable and still be refused (or a booked hire deferred).
- **F-02 (Medium):** the field pass changes residue/compaction/soil but does not
  stamp `seedbedPrepared`, so the downstream planting establishment credit is
  never earned from a custom till hire.
