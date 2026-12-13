# Stage 3: Work enabled, crop scope and compatibility

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `manage_forage` actions and `start_work_order` operations `mow_forage`, `rake_forage`, `bale_forage`, `terminate_cover`, `harvest`. |
| Schema | Forage tool schema in `src/farmbench/tools/registry-work-order-forage.ts`; generic fallback schema for `start_work_order`. |
| Registration | All four operations are in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:77-84`). |
| Crop-scope gate | `machineCapabilityVerdict` (`machine-capability.ts:528-555`): for mow/rake/terminate/harvest without an explicit header, the bound implement's `crop_scope` must cover the field crop, else `CROP_SCOPE_MISMATCH` with `configure_machine`. |
| Stand gate | `src/farmbench/engine/forage.ts#forageCutBlockReason` (`:415-474`) refuses a non-forage crop, no stand, over-acres, already cut this year and a pending windrow. |
| Mounted-implement gate | `machineCapabilityVerdict` (`machine-capability.ts:556-585`); 75 hp attached implement vs tractor power (`:785-805`). |
| Attach / travel | 0.5 h / 8 kph as `switchHoursPending`, consumed by the scheduler. |
| Operator | `operatorQualifiedForOperation`; `mow_forage`/`rake_forage`/`harvest` map to `machine_operator` (`scheduler/index.ts:262-272`). |
| Capacity | 5.5 ac/h catalog literal replaces the geometric rate (`registry-work-orders.ts:950-995`). |
| Double-booking | Laid-up/lease-expired/grounded/out-of-service refusals and per-tick re-validation. |
| Persisted state | Order coverage/progress/zones; `field.lastForageCutYearIndex`, forage windrow records. |
| Observation | Refusal codes in tool data; field status stand and crop. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

The cutter's four operations are real orders, and the exact crop scope is a hard activation gate: a mow or harvest order on corn, soybean or potato is refused, not warned. The same verdict checks the implement and tractor hp. Attach time, operator qualification and crew hours bind or queue with a path.

## Gaps

None.
