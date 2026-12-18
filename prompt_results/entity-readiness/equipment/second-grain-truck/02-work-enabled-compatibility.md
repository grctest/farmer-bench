# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `haul`, `unload_grain`, `transport_machine` listed in `EQUIPMENT_OPERATIONS` and on the catalog row. |
| Reachable | PASS | Capability verdict + truck-slot capacity + cash/delivery gates admit a correctly bound haul. |
| Executed | PASS | `activate_work_order`/`haul_load` bind the machine and call the real handler. |
| Effective | PASS | Both trucks can bind two distinct live orders and both move bushels through `applyHaulWorkOrder`. |
| Observable and recoverable | PASS | Capability and double-booking refusals return named codes with `enablingTool`. |
| Settled and durable | PASS | Bound orders persist; invariants reject dangling machine references. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; economics are unproven (see stage 12). |

## Complete trace

- **Public tool/action and schema.** `haul_load`, `schedule_delivery`, `activate_work_order`, `unload_grain`, `configure_machine`, `get_action_capacity`. `EQUIPMENT_OPERATIONS` includes `haul` (line 26), `unload_grain` (18), `transport_machine` (27) at `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`; the second truck's row carries all three (`equipment.json`, 294).
- **Registration/availability.** Tools admitted through `TOOL_REGISTRY`/`providerVisibleTools` (`src/farmbench/tools/registry.ts`, 844–905, 968–970); `externalLaborAllowed`/phase gates applied in `availableToolsForState` (1054).
- **Handler.** `src/farmbench/tools/registry/logistics.ts#haul_load` (946–1293) selects a bound machine by explicit `machineId` or auto-finds a serviceable `haul`-capable machine (1108–1126), runs `haulLoadGate` (1127–1133), creates the work order (1134–1145), consumes the delivery booking (1146–1168), and activates with the chosen machine (1182–1229).
- **Engine mutation.** `src/farmbench/engine/crop-haul.ts#haulLoadGate` (387–455) checks the bound truck's catalog `haul` capability and 25-short-ton payload. `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (112–169) checks out-of-service, lease expiry, delivery, grounded, capability and truck double-booking. `src/farmbench/engine/machinery.ts#checkMachineConfigure` (849–981) prices attachment/header switches and refuses incompatible power/capability.
- **Scheduler/Night caller.** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (343–408) counts serviceable `grain_truck*` units into `trucks` (381–383, 398); `isTruckMachine` (222–234) requires serviceable, delivered, non-grounded. `TRUCK_OPERATIONS` (240–244) masks truck work. Completion `applyHaulWorkOrder` is invoked from `src/farmbench/engine/crop-completion.ts#applyWorkOrderCompletion` (1799–1801).
- **Persisted state/invariants.** Orders hold `machineId`; `machineCapabilityVerdict` double-booking refusal (`TRUCK_DOUBLE_BOOKING_CODE = 'TRUCK_ALREADY_BOUND'`, capacity.ts 259) persists across ticks; invariants reject orders naming unknown machines (invariants.ts 934–940).
- **Observation/alert.** `get_machinery_status` publishes `payloadTons` and `capabilities` from the catalog (789–792, 688); `get_action_capacity` exposes truck slots; refusals name `enablingTool: 'get_action_capacity'` (machine-capability.ts 146).
- **Ledger/NAV settlement.** Freight posted at booking (logistics.ts 1230–1246); handling fee + received lot posted at completion (`crop-haul.ts#applyHaulWorkOrder`, 555–575, 677–690).
- **Exact source symbols.** `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#assertOperationCoverage` (283–304); `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` (88); `src/farmbench/engine/scheduler/capacity.ts#isTruckMachine`, `#TRUCK_OPERATIONS`, `#truckDoubleBookingRefusal` (268–296); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` (424–495); `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/tools/registry/logistics.ts#haul_load`.

## Entity-specific checks

- **Two trucks, two loads, one tick:** `truckDoubleBookingRefusal` (capacity.ts 268–296) refuses binding the *same* `machineId` to a second live truck order; two *different* serviceable trucks (`grain_truck_25t` + `grain_truck_second`) each occupy one of the two truck slots counted by `capacityResourcesForState`. This is the core parallelisation claim, and it is present in source.
- **Compliance before binding:** `haulComplianceVerdict` (scheduler/index.ts 424–495) checks 80,000 lb GVW (447–457), Feb–Apr 15,000 lb axle (458–473) and catalog payload tons (475–493); `registry-work-order-activation.ts` rechecks axle (578–609), CDL distance from the persisted destination (533–577) and the shared verdict (610–630). A caller-supplied `distanceKm` is ignored and echoed in `ignoredArgs` (541–546, 572–574).
- **Both move bushels:** `applyHaulWorkOrder` is keyed by `haulReceiptLotId(order.id)` (crop-haul.ts 469–470), so two different orders produce two distinct received lots in `ELEVATOR_RECEIVING_STRUCTURE_ID` (577–666) without double-counting; idempotency prevents the same order filling twice.
- **Mount/power scope:** the truck is `self_propelled`, `power_hp: null`, `crop_scope: []`; `checkMachineConfigure`'s power/header checks are neutral for it (it cannot be fitted with a combine header; `headerMount==='combine'` requires `powerUnitKind==='combine'`, 943–954).

## Findings

- No stage-specific finding. TR2-PAYLOAD-WEIGHT-DEFAULT (Low) concerns the 56 lb/bu default used by these gates and is recorded in stage 3/findings.

Back to the [pack index](README.md).
