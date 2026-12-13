# Stage 3: Work enabled, crop scope and compatibility

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `harvest_field` / `start_work_order` `operation: "harvest"`; `activate_work_order`. |
| Schema | Harvest tool schema in `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; generic fallback schema. |
| Registration | `harvest` in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:72`). |
| Crop-scope gate | `machineCapabilityVerdict` (`machine-capability.ts:528-555`): headerless harvest requires the bound implement's `crop_scope` to cover the field crop; potato, corn and other fields are refused `CROP_SCOPE_MISMATCH`. |
| Header path | A configured header instead runs `headerCoversCrop` and the priced mismatch path (`machine-capability.ts:842-900`). |
| Hp gate | Attachment 200 hp vs tractor `power_hp` (`machine-capability.ts:785-805`); `checkMachineConfigure` (`machinery.ts:949-975`). |
| Attach / travel | 0.5 h / 8 kph as `switchHoursPending`, consumed by the scheduler. |
| Operator | `operatorQualifiedForOperation`; `harvest` maps to `machine_operator` (`scheduler/index.ts:256`); foremen barred from harvest. |
| Capacity | 2.5 ac/h catalog literal (`registry-work-orders.ts:950-995`). |
| Zoned harvest | Whole-zone scoped with acreage tolerance (`lat.md/scheduler.md#Work orders`). |
| Double-booking | Laid-up/lease-expired/grounded/out-of-service refusals and per-tick re-validation. |
| Persisted state | Order coverage/progress/zones; machine binding. |
| Observation | Proposed-order alerts; refusal codes. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

The lift is a real harvest work order, the `[sugar_beet]` scope is a hard activation gate on the headerless path, the 200 hp requirement is enforced for a 3 m set, and operator/specialty/crew-hours gate or queue with a path.

## Gaps

None.
