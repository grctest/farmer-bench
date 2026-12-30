# Stage 2 — Work enabled and compatibility

## Status

**Partially functional.** The truck is correctly limited to haul/unload/transport
operations, the payload/GVW/spring-axle/CDL gates exist, and two trucks can be
bound to two different loads at the same tick. Two advertised capabilities
(`unload_grain`, `transport_machine`) have no meaningful truck workflow
(SGT-F-05) and the binding authority is not `checkMachineConfigure` as the
prompt assumes (SGT-F-09).

## Evidence matrix

| Requirement | Public tool / action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| Truck capabilities carry payload class | — | catalog `grain_truck_second.payload_tons = 25`; `fuel_l_per_km = 0.35` | — | — | — | — | `get_machinery_status.payloadTons = 25` | — | `catalog/data/equipment.json`, `tools/registry/machinery.ts#get_machinery_status` (source-verified) |
| Operation whitelist | `activate_work_order`, `start_work_order` | `machineCapabilityVerdict` requires the bound machine's `capabilities` to include `order.operation` (haul/unload_grain/transport_machine pass; till/plant/harvest fail `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE`) | `activateOperationWorkOrder` | binds machine + operator; `truckDoubleBookingRefusal` refuses a second live truck order on one machine | `runScheduler` re-checks `machineCapabilityVerdict` for active dispatch and weather-paused resume | `order.machineId`, `status`, `configuredAttachmentId`; invariants resolve `order.machineId` to a machine | `paused_operator` alerts on breakdown | no ledger on bind | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `engine/scheduler/capacity.ts#truckDoubleBookingRefusal` (source-verified) |
| Payload gate | `haul_load`; `activate_work_order` | `haulLoadGate` requires catalog `capabilities.includes('haul')`, `bushels <= floor(payload_tons × 2000 / 56) = 892 bu`; `haulComplianceVerdict` same payload check | `haul_load` handler; activation | rejects `PAYLOAD_EXCEEDED` before work-order creation; activation re-checks `PAYLOAD_EXCEEDED` | scheduler `haulComplianceVerdict` before dispatch | no order created on `haul_load` rejection | code in result with `machineId`, `capacityBu`, `payloadTons` | no ledger | `engine/crop-haul.ts#haulLoadGate`, `engine/scheduler/index.ts#haulComplianceVerdict` (source-verified) |
| 80,000 lb GVW | `haul_load`; `activate_work_order` | `loadLb = bushels × 56`; `GVW_BREACH` when > 80,000; hit only above the 892 bu payload cap unless a test catalog raises payload | same | `haulLoadGate` returns `GVW_BREACH`; `haulComplianceVerdict` returns `GVW_BREACH` | same | no order created | code + `grossVehicleWeightLb` / `limitLb` | none | `engine/calibrated-livestock.ts#CALIBRATED_MACHINERY` (`grossVehicleWeightLb: 80_000`), `engine/crop-haul.ts#haulLoadGate` (source-verified) |
| Feb–Apr 15,000 lb spring axle limit | `haul_load`; `activate_work_order` | 3 axles (`GRAIN_TRUCK_AXLES`), `axleLimitLb(month)` = 15,000 for months 2–4; `perAxleLb = ceil(bushels×56/3)`; max 803 bu in that window | same | `SPRING_FROST_AXLE_LIMIT` (crop-haul) / `AXLE_FROST_LIMIT` (activation + dispatch) | same | no order created; order is refused if activated in Feb–Apr over 803 bu | code + `axleLimitLb`, `perAxleLb`, month, `enablingTool: reschedule` | none | `engine/calibrated-livestock.ts#axleLimitLb`, `engine/crop-haul.ts#haulLoadGate`, `tools/registry-work-order-activation.ts` (source-verified) |
| 150-mile CDL farm exemption | `activate_work_order` | `FARM_CDL_EXEMPT_MILES = 150`; `cdlGateForHaul` uses `regulatoryHaulDistanceKm(order)` (destination map: elevator 18, coop 28, processor 42, feed mill 24, food hub 35, direct 12) and ignores caller `distanceKm` | `activateOperationWorkOrder` | rejects `REGULATORY_BLOCK` with reasons; no order activation | `runScheduler` also uses `haulDistanceKmForDest` | persisted order destination; no caller distance | code + `distanceKm`, `exemptMiles`, `ignoredArgs` | none | `engine/task-assignments.ts#FARM_CDL_EXEMPT_MILES`, `#cdlGateForHaul`, `tools/registry-work-order-activation.ts#regulatoryHaulDistanceKm` (source-verified) |
| Two trucks bound to two distinct loads in one tick | `haul_load` (per order) then `activate_work_order` | `capacityResourcesForState` sets `trucks = serviceableTrucks`, counting every serviceable truck (`equipmentId` prefix `grain_truck`, condition > 0, not out of service, delivered, not laid up); `truckDoubleBookingRefusal` only refuses the *same* truck; `boundTruckSlots` gates dispatch at `truckSlots` | `haul_load` binds a requested `machineId` (or first serviceable `haul` machine) and activates | two `WorkOrderState` entries with distinct `machineId`, both `active`; scheduler `truckSlotsInUse < truckSlots` allows both lanes | `runScheduler` iterates both orders; each progresses independently | `workOrders` persist both; `assertStateInvariants` validates machine references | both `progressPct` updated | each haul posts its own freight/fuel | `engine/scheduler/capacity.ts#capacityResourcesForState`, `engine/scheduler/index.ts` (source-verified) |
| Both actually move bushels via grain-handling to buyer/bin | `haul_load` → `applyHaulWorkOrder` | `createOperationWorkOrder` for `haul_grain`; same-day `schedule_delivery` booking covering bushels required (`SLOT_REQUIRED`) | `haul_load`; `applyHaulWorkOrder` | `postLedgerEntry` for haul handling fee; source lot reduced; received lot `L-<orderId>-ELEV` minted at `ELEVATOR_RECEIVING_STRUCTURE_ID`; `elevator.tickets++`; delivery booking consumed; trailer bed stamped | scheduler completes the order; `applyHaulWorkOrder` is single-shot by received-lot id | inventory + `elevator.tickets`; `haulHasReceipt` prevents re-post | result includes `acceptedBu`, `deferredBu`, `queueWaitHours` | `storage`/`cash` handling fee; freight on booking | `engine/crop-haul.ts#applyHaulWorkOrder`, `engine/state/invariants.ts#ELEVATOR_RECEIVING_STRUCTURE_ID` (source-verified) |

## Derived arithmetic (source-verified)

- 25 short tons = 50,000 lb / 56 lb/bu = **892 bu**; 80,000 lb GVW is therefore
  not binding before payload for a 25 t truck.
- In February–April the 15,000 lb/axle cap over 3 axles = 45,000 lb / 56 =
  **803 bu**; a full 892 bu spring load is refused.
- Default buyer distances (18–42 km) are all below 150 miles (241 km), so the
  CDL gate does not bind on standard destinations; the 150-mile exemption is
  structure-only in a standard run.
- `DEFAULT_BUSHEL_WEIGHT_LB = 56` is used for every crop in the haul gates; the
  per-crop `publishedTestWeightBandForCrop` authority is not consumed there, so
  a heavier test-weight crop can pass the 892 bu payload cap while exceeding
  50,000 lb (SGT-F-11).

## Findings

- **SGT-F-05 (Medium):** `unload_grain` and `transport_machine` are advertised
  but not reachable as meaningful truck actions.
- **SGT-F-09 (Low):** `checkMachineConfigure` is attachment/power only; the
  operation whitelist and compliance gates are the scheduler/activation
  authorities.

## Assessment

The core parallelisation mechanism is present: a second serviceable truck
supplies a second truck slot and can be bound to a distinct load in the same
tick while the same-truck double-booking gate remains fail-closed.
