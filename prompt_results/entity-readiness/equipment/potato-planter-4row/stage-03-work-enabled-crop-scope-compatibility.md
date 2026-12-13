# Stage 3: Work enabled, crop scope and compatibility

Verdict: **Functional**, with finding **PLANTER-01** (published rate is catalog ac/h; condition scaling happens later).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `plant_field` (field-work) and `start_work_order` `operation: "plant"`; `activate_work_order`. |
| Schema | Planting tool schema in `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; generic fallback schema for `start_work_order`. |
| Registration | `plant` in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:66`). |
| Crop-scope gate | `machineCapabilityVerdict` `plant` branch (`machine-capability.ts:810-840`): a scoped planter (`crop_scope` non-empty) must cover the planned crop, else `CROP_SCOPE_MISMATCH` with `plant_field`. Scope comes from the bound implement, never a caller label. |
| Hp gate | Attachment 150 hp vs tractor `power_hp` (`machine-capability.ts:785-805`); `checkMachineConfigure` (`machinery.ts:949-975`). |
| Attach / travel | 0.5 h / 8 kph as `switchHoursPending`, consumed before productive hours (`scheduler/index.ts:1084-1099`). |
| Operator | `operatorQualifiedForOperation`; `plant` maps to `machine_operator` (`scheduler/index.ts:253`). |
| Crew hours | `availableCrewHours` / `schedulableCrewSlots`. |
| Capacity | 3 ac/h catalog literal becomes `areaRateAcH` (`registry-work-orders.ts:950-995`). |
| Condition scaling | `machineWorkRateFactor(condition)` × attachment condition × `(1 − slip)` at dispatch (`scheduler/index.ts:1096-1105`), i.e. after the order is created. |
| Double-booking | Laid-up/lease-expired/grounded/out-of-service refusals and per-tick re-validation. |
| Persisted state | Order coverage/progress/zones; machine binding. |
| Observation | Proposed-order alerts; refusal codes. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

The order is a real planting work order, the `[potato]` scope is a hard activation gate, the 150 hp requirement is enforced, and attach time is charged. The planted area rate is the catalog 3 ac/h; a worn machine's slower effective rate appears only in the scheduler's productive hours, so the order's stated completion time is optimistic at low condition. That is PLANTER-01, a Low disclosure/consistency issue rather than a broken gate.

## Gaps

- **PLANTER-01** (Low): either price the order at the condition-scaled rate or disclose the condition factor in the order view.
