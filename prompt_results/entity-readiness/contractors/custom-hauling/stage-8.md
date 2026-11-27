# Stage 8 — Interaction with fields, herds, machines and staff

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Booking consumes a real field but does not change crop/soil | `machinery.ts:2089-2095,2404-2442`; `coop-system.ts:743-749` | source-verified | Present |
| Hired crew-days substitute without double-counting labour | `machinery.ts:2955-2957,3041-3043` | source-verified | Present |
| Bin drawdown / receiving touched only by true delivery path | `crop-haul.ts:168-226`; `logistics.ts:299-320,635-655` | source-verified | Booked path does not touch inventory |
| Distinct from `trucking`, `combine_harvest`, `till` | service id + `opMap` | source-verified | Distinct ids; both haul services share op `haul` |

## Trace
The booked hire writes a scheduled item with `supplierId: fieldId` but no field mutation (`machinery.ts:2404-2442`; `coop-system.ts:743-749`). Crew-days are charged as `quantity` (`2411`) and the contractor job reports zero owned-machine wear/fuel (`3041-3043`). Grain moves only through `applyHaulWorkOrder` (`crop-haul.ts:139-226`) or the elevator delivery path (`logistics.ts:299-320`). `hauling` and `trucking` both map to `haul` (`machinery.ts:2524,2527`) but remain distinct `productId` values in bookings and capacity context.

## Verdict
**Partially functional** — field isolation and no double-counting are source-verified; immediate grain movement is a real divergence from recorded-only.
