# 2. Work enabled and compatibility (power, mount, crop scope, headers/options)

## Scope

`haul`, `unload_grain`, `transport_machine` capabilities on a 25-short-ton payload.
Verify the capability gate, payload/GVW/spring-frost-axle checks, the 150-mile CDL farm
exemption, a legal load that actually moves bushels, and refusal of an overweight or
out-of-exemption order.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact schema / source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Capability gate | `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts`) | bound `boundEquip.capabilities` must include `haul` / `unload_grain` / `transport_machine` | activate + auto-dispatch share the gate | — | refusal `NO_CAPABLE_EQUIPMENT`; `TRUCK_ALREADY_BOUND` for a second truck order | source-verified |
| Truck double-booking | `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` | `TRUCK_DOUBLE_BOOKING_CODE = 'TRUCK_ALREADY_BOUND'` | `machineCapabilityVerdict` | — | refusal names bound order; `enablingTool: get_action_capacity` | source-verified |
| Payload cap | `src/farmbench/engine/crop-haul.ts#haulLoadGate` | `payload_tons: 25` → `floor(25*2000/56) = 892 bu` | called from `haul_load`, `schedule_delivery` | — | `PAYLOAD_EXCEEDED {capacityBu, payloadTons}` | source-verified |
| GVW | `haulLoadGate` + `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY.grossVehicleWeightLb` | 80,000 lb | same | — | `GVW_BREACH` (unreachable at 25 t payload: 49,952 lb < 80,000 lb) | source-verified |
| Spring frost axle | `haulComplianceVerdict` / `haulLoadGate` / `activateOperationWorkOrder` | `axleLimitLb(month 2..4) = 15,000 lb`, 3 axles → ≤ 803 bu | activation + haul | — | `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT` with `maxBu`/`perAxleLb` | source-verified |
| CDL exemption | `src/farmbench/engine/task-assignments.ts#cdlGateForHaul` + `FARM_CDL_EXEMPT_MILES = 150` | distance from `regulatoryHaulDistanceKm(order)` | `activateOperationWorkOrder`, `operatorQualifiedForOperation` | — | `REGULATORY_BLOCK` with reasons; **unreachable** (max dest 42 km = 26 mi) | source-verified (finding F-GT-04) |
| Legal haul moves grain | `haul_load` (`src/farmbench/tools/registry/logistics.ts:1019`) → `applyHaulWorkOrder` | `haul_grain {lotId, bushels, dest}`; requires same-day `schedule_delivery` | `applyHaulWorkOrder` (`crop-haul.ts`) | moves `bushels` into `L-<order.id>-ELEV` buyer lot in `ELEVATOR_RECEIVING_STRUCTURE_ID`; decrements source lot | `storage` debit / `cash` credit handling fee (3¢/bu), `elevator.tickets++`, booking consumed | source-verified |
| Elevator settlement | `settle_elevator` | `src/farmbench/tools/registry/logistics.ts` | `sellSpotLot` / ticket builder | `cash` credit, `marketing` debit, queue idle; grade/dockage | `buildSettlementTicket` reconciles posted cash | source-verified |
| Unload capability | `unload_grain` (`machinery-logistics.ts:591`) | requires `machine.grainTankCapacityBu` | `machineryToolEntries`/logistics | rejects `grain_truck_25t` (`grain_tank_bu: null`) | `VALIDATION_ERROR: machine has no grain tank` | source-verified (finding F-GT-02) |

## Trace

1. `haul_load` requires a same-day `schedule_delivery` booking covering the bushels, then
   runs `haulLoadGate(boundMachine, bushels, day, equipmentCatalog)`; a non-haul machine or a
   truck that is out of service is not selected. On success it creates a `haul` work order
   with `{kind:'haul_grain', lotId, bushels, dest}`, activates it (binding a truck and
   `W-owner` or a named operator), posts freight (`marketing` debit / `cash` credit) and
   returns the queue projection. On completion `applyHaulWorkOrder` posts the per-bushel
   handling fee and moves the grain into a buyer lot; a second completion is suppressed by the
   deterministic `L-<order.id>-ELEV` idempotency key.
2. Capability is enforced per-bound-machine (`machineCapabilityVerdict`), not fleet-wide: a
   non-truck cannot bind a haul order.
3. Overweight loads: an ordered load above 892 bu is refused `PAYLOAD_EXCEEDED`; in Feb–Apr
   any load above 803 bu is refused the spring-frost axle limit with the maximum bushels in
   `data`; the GVW guard exists but cannot be reached by a 25-ton payload.
4. The CDL gate is reached on activation/dispatch but cannot fire because every destination
   distance is inside the 150-mile exemption (finding F-GT-04).
5. `unload_grain` cannot execute for the truck because the truck carries no grain tank
   (finding F-GT-02). The truck's real unloading path is `haul_load` + `settle_elevator`.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Partially functional**. Core legal haul path works in source; four defects
  remain: F-GT-01 (road fuel distance), F-GT-02 (dead `unload_grain` capability),
  F-GT-03 (56 lb/bu payload weight), F-GT-04 (unreachable CDL gate).
- Cross-cutting: F-GT-01 (fuel), F-GT-03 (payload). GVW note: 25 t payload (49,952 lb) is
  below the 80,000 lb GVW limit, so `GVW_BREACH` is unreachable for this entity.

