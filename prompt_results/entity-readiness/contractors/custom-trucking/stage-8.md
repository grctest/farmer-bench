# Stage 8 — Interaction with fields, herds, machines and staff

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Booking consumes a real field but does not change crop/soil/bin | `machinery.ts:2404-2442`; `coop-system.ts:743-749` | source-verified | Present |
| Hired crew-days substitute without double-counting | `machinery.ts:2955-2957,3041-3043` | source-verified | Present |
| Driver CDL / exemption and axle rules bind real delivery | no contractor-branch check found | source-verified | Advisory only for this service |
| Distinct from `hauling`, `combine_harvest`, `till`, `plant` | service id + `opMap` | source-verified | Distinct ids |

## Trace
A booked hire writes a scheduled item with the field as `supplierId` but no field/inventory mutation (`machinery.ts:2404-2442`; `coop-system.ts:743-749`). Crew-days are reported with zero owned-machine wear/fuel (`machinery.ts:3041-3043`). Grain moves only via `applyHaulWorkOrder` (`crop-haul.ts:139-226`) or the elevator delivery path (`logistics.ts:299-320`). `trucking` and `hauling` both map to `haul` (`machinery.ts:2524,2527`) but remain distinct service ids and capacity contexts.

## Verdict
**Partially functional** — field/bin isolation and no double-counting real; CDL/axle rules are not enforced by this service.
