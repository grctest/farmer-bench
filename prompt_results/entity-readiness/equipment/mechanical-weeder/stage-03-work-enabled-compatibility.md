# Stage 3: Work enabled and compatibility

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `start_work_order` `operation: "weed"` (`src/farmbench/tools/registry/scheduler.ts:340-368`); `activate_work_order` (`:372`). |
| Schema | Fallback arg schema; `operation`, `attachmentId`/`implementId`, `machineId`, `operatorId` are handler-read keys. |
| Registration | `weed` in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:71`). |
| Mounted-implement gate | `machineCapabilityVerdict` (`machine-capability.ts:556-585`): weed requires a mounted implement on a tractor with enough horsepower. |
| Hp gate | Attachment `required_power_hp` 75 against the tractor's `power_hp` (`machine-capability.ts:785-805`); `checkMachineConfigure` enforces the same at attach (`machinery.ts:949-975`). |
| Attach / travel | 0.5 h and 8 kph (`ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`), persisted as `switchHoursPending`/`totalDistanceKm` and consumed before productive hours (`scheduler/index.ts:1084-1099`). |
| Capacity | `createOperationWorkOrder` reads the 6.1 m row; `acres_per_hour` null so the geometric plan at 6.1 m and the published 6 kph fallback applies (`registry-work-orders.ts:950-995`). |
| Operator | `operatorQualifiedForOperation`; `weed` maps to `machine_operator` (`scheduler/index.ts:262`); specialty + field skill floor + shift cap. |
| Crew hours | `scheduler/capacity.ts#availableCrewHours`, `#schedulableCrewSlots`. |
| Double-booking | Laid-up, past-lease, grounded, out-of-service and truck-double-booked refusals; per-tick re-validation (`scheduler/index.ts:1040-1060`). |
| Persisted state | Order operation/field/machine/operator/zones/coverage/`switchHoursPending`. |
| Observation | Proposed-order alerts naming `activate_work_order`; pause and refusal codes. |
| Ledger / NAV | None in this stage. |
| Evidence class | source-verified. |

## Assessment

The order is real and requires a mounted weeder behind a tractor of at least 75 hp. A 75 hp utility tractor exactly meets it. Operator qualification, specialty and crew hours gate or queue the work with an activation path, and attach time is charged.

## Gaps

None.
