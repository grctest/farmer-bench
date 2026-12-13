# Stage 3: Work enabled and compatibility

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `start_work_order` with `operation: "stone_pick"` (`src/farmbench/tools/registry/scheduler.ts:340-368`); `activate_work_order` binds machine and operator (`scheduler.ts:372`). |
| Schema | `schemaWithExtraArgs('start_work_order', 'scheduler', {...})`; `operation` is a handler-read key, so the fallback schema admits it. |
| Registration | `stone_pick` is in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`work-orders.ts:82`). |
| Availability | Phase `M/A/E`; `machineCapabilityVerdict` is the shared activation/dispatch gate. |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`registry-work-orders.ts:386`). |
| Capability gate | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`: attachment capability must include `stone_pick` (`machine-capability.ts:766-807`) and the power unit must meet `required_power_hp` 75 (`machine-capability.ts:785-805`). |
| Configure gate | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`machinery.ts:885-1017`): `powerHp < requiredPowerHp` → `IMPLEMENT_INCOMPATIBLE`; attach switch = 0.5 h and 8 kph travel (`ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`). |
| Capacity derivation | `createOperationWorkOrder` reads the bound implement's catalog row; `acres_per_hour` 3 becomes `areaRateAcH` (`registry-work-orders.ts:950-995`). |
| Operator | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`; `stone_pick` maps to the `machine_operator` specialty (`scheduler/index.ts:262`). |
| Crew hours | `src/farmbench/engine/scheduler/capacity.ts#availableCrewHours` / `schedulableCrewSlots`. |
| Double-booking | `machineCapabilityVerdict` refuses laid-up, past-lease, grounded, out-of-service and truck-double-booked units; scheduler re-validates every tick (`scheduler/index.ts:1040-1060`). |
| Persisted state | `WorkOrderState` operation/field/machine/operator/zones/coverage, `switchHoursPending`, `progressPct`. |
| Observation / alert | Work-order rows and `proposed` order alerts naming `activate_work_order`; `MACHINE_LAID_UP`, `IMPLEMENT_INCOMPATIBLE` codes. |
| Ledger / NAV | No cash in this stage; fuel and wear settle at work (stage 6/7). |
| Evidence class | source-verified. |

## Assessment

`stone_pick` is a real, registered operation reachable from `start_work_order`.
A 75 hp utility tractor exactly satisfies the picker's 75 hp requirement; a
smaller unit is refused by both `checkMachineConfigure` and the shared verdict.
A tractor without the picker cannot run the order because the operation is
supplied by the implement. Attaching the picker adds 0.5 h and 8 km of switch
work to the order (`switchHoursPending`), which the scheduler consumes before
productive hours (`scheduler/index.ts:1084-1099`), and charges the bound
operator's hours.

One nuance versus the audit brief: the 3 ac/h is **not** derived at dispatch
from width × speed. The catalog row publishes `acres_per_hour: 3` and that
literal replaces the geometric plan rate; condition (`machineWorkRateFactor`)
and operator slip then scale the productive hours, not the area rate. The
published-rate path is the documented authority (`registry-work-orders.ts:
950-995`), so this is a description mismatch, not a defect.

## Gaps

None that block the work path.
