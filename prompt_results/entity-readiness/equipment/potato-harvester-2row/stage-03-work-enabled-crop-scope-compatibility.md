# Stage 3: Work enabled, crop scope and compatibility

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `harvest_field` (field-work) and `start_work_order` `operation: "harvest"`; `activate_work_order`. |
| Schema | Harvest tool schema in `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; generic fallback schema for `start_work_order`. |
| Registration | `harvest` in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:72`). |
| Crop-scope gate | `machineCapabilityVerdict` (`machine-capability.ts:528-555`): headerless mow/rake/terminate/harvest checks the bound implement's `crop_scope`; a sugar-beet, corn or grain field is refused `CROP_SCOPE_MISMATCH` despite caller labels. |
| Header path | If a header id is configured, `headerCoversCrop` and the priced mismatch path apply instead (`machine-capability.ts:842-900`). |
| Hp gate | Attachment 150 hp vs tractor `power_hp` (`machine-capability.ts:785-805`); `checkMachineConfigure` (`machinery.ts:949-975`). |
| Attach / travel | 0.5 h / 8 kph as `switchHoursPending`, consumed by the scheduler. |
| Operator | `operatorQualifiedForOperation`; `harvest` maps to `machine_operator` (`scheduler/index.ts:256`); foremen barred from harvest. |
| Capacity | 2 ac/h catalog literal (`registry-work-orders.ts:950-995`). |
| Zoned harvest | Whole-zone scoped with acreage tolerance (`lat.md/scheduler.md#Work orders`). |
| Double-booking | Laid-up/lease-expired/grounded/out-of-service refusals and per-tick re-validation. |
| Persisted state | Order coverage/progress/zones; machine binding; harvest summary. |
| Observation | Proposed-order alerts; refusal codes. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

The lift is a real harvest work order. The `[potato]` scope is a hard activation gate for the headerless path, the 150 hp requirement is enforced, and the operator/specialty and crew-hours gate or queue with a path. Capacity is the catalog 2 ac/h; condition scaling happens in the scheduler (same PLANTER-01-style ordering note as other equipment, but not called a defect here).

## Gaps

None.
