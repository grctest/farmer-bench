# Stage 3: Work enabled and compatibility

Verdict: **Functional**, with a partial **HOE-01** row-spacing match.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `start_work_order` `operation: "weed"` (`src/farmbench/tools/registry/scheduler.ts:340-368`); `activate_work_order` (`:372`). |
| Schema | Fallback arg schema; `operation`, `attachmentId`/`implementId`, `machineId`, `operatorId` handler-read. |
| Registration | `weed` in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (`:71`). |
| Mounted-implement gate | `machineCapabilityVerdict` (`machine-capability.ts:556-585`). |
| Hp gate | 75 hp attachment vs tractor `power_hp` (`machine-capability.ts:785-805`); `checkMachineConfigure` (`machinery.ts:949-975`). |
| Hoe tool resolution | `weedToolForOrder` (`application-constraints.ts:997-1030`) from persisted bindings, never a caller `tool` label. |
| Activation refusals | `HOE_NON_ROW_CROP` (`isRowCrop`), `ROW_SPACING_MISMATCH` when persisted row spacing < 0.3 m, `CANOPY_CLOSED` for late stages (`registry-work-order-activation.ts:843-900`). |
| Row-spacing limit | The catalog publishes no row spacing for the hoe; the gate is a generic narrow-row threshold, not a match of hoe/tractor track width to the planted rows. |
| Attach / travel | 0.5 h and 8 kph persisted as `switchHoursPending`/`totalDistanceKm`, consumed before productive hours (`scheduler/index.ts:1084-1099`). |
| Operator | `operatorQualifiedForOperation`; `weed` maps to `machine_operator` (`scheduler/index.ts:262`); skill drives injury at completion. |
| Capacity | 6.1 m catalog row; `acres_per_hour` null so the geometric plan at 6.1 m and 6 kph applies (`registry-work-orders.ts:950-995`). |
| Double-booking | Laid-up/lease-expired/grounded/out-of-service refusals and per-tick re-validation (`scheduler/index.ts:1040-1060`). |
| Persisted state | Order operation/field/machine/operator/zones/coverage/`switchHoursPending`. |
| Observation | Proposed-order alerts; refusal codes with data. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

The hoe is a real mounted implement requiring ≥ 75 hp and a qualified operator,
with attach time charged. Its distinguishing gates are live at activation: it
refuses a broadcast crop, a closed canopy and very narrow rows. HOE-01 is only
partially closed: there is no implement-level row-spacing figure to compare
against, so "aligned rows" is approximated by a 0.3 m floor from zone metadata.

## Gaps

- **HOE-01 partial** (Low-Medium): add a published hoe row-spacing/track width to the catalog and compare it to the field's planted row spacing instead of a hardcoded floor.
