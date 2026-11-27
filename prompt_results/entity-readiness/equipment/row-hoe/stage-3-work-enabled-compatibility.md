# Stage 3 — Work enabled and compatibility

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `weed` is a real work order | `tools/registry/scheduler.ts#start_work_order:272-288`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-42`; `tools/registry-work-orders.ts#createOperationWorkOrder:184-420` | `source-verified` | Exposed / Executed | Pass — `operation: 'weed'` is accepted; order record created with acres/plan |
| 75 hp tractor + 6.1 m hoe admitted; unmatched unit rejected | `engine/machinery.ts#checkMachineConfigure:463-524` (power at `:483-497`, capability at `:498-509`); `tools/registry/machinery-configure.ts:140-160`; `tools/registry-work-order-activation.ts#resolveMachineBinding:852-869` | `source-verified` | Executable | Pass **only when** `attachmentId` is explicitly supplied; without it `requiredPowerHp` is null and the power check is skipped (`RH-008`) |
| 0.5 h attach and 8 kph travel | `engine/machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`, `#checkMachineConfigure:514-523`; `tools/registry/machinery-configure.ts:366-391`; `tools/registry-work-order-activation.ts:625-654` | `source-verified` | Executed | Pass — 0.5 h → 4 km added to order `totalDistanceKm`/`remainingDistanceKm` on a changed attachment |
| Skilled operator and crew slots bind or queue | `engine/scheduler/index.ts#operatorQualifiedForOperation:238-308` (`FIELD_WORK_MIN_SKILL:206`), `availableOperatorIds:1167`; `tools/registry-work-order-activation.ts:571-609`; `engine/scheduler/capacity.ts#capacityResourcesForState:60-95` | `source-verified` | Reachable / Executed | Pass — hired hand skill < 0.5 refused; full fleet/crew queues with `phase_capacity` path |
| Capacity follows width/speed/`machineWorkRateFactor` | `tools/registry-work-orders.ts:316-326` (defaults `implementWidthM 6`, `speedKmh 6`); `engine/physics.ts#planOperation:33+`; `engine/scheduler/index.ts:600`; `engine/scheduler/work-orders.ts:847-863` | `source-verified` | Effective | **Fail** — width/speed are caller arguments, catalog 6.1 m is used only for `transportWidthM` (`tools/registry-work-order-activation.ts:876-879`); `machineWorkRateFactor` does apply to productive hours (`RH-003`) |
| Row spacing / aligned rows gate | `engine/application-constraints.ts#isRowCrop:696-698`, `#weedToolDecision:714-769`; `engine/state/realism-contracts.ts:41` (zone-only `rowSpacingM`) | `source-verified` | Effective | **Fail** — the gate is a crop-id set membership, not measured row spacing or alignment (`RH-012`) |
| No double-booking of a committed/grounded/laid-up hoe | `engine/scheduler/work-orders.ts#boundMachineIds:1317-1330`; `engine/state/invariants.ts:842`; `tools/registry-work-order-activation.ts:591-595`; `engine/scheduler/machine-capability.ts:74-104` | `source-verified` | Effective | Partial — power unit double-booking and grounded checks are live; attachment (`configuredAttachmentId`) is untracked and unvalidated (`RH-013`); `laidUp` absent from all gates (`RH-006`) |

## Full end-to-end trace

- **Public tool / exact schema:** `start_work_order` (`action: start`, `phase: M/A/E`, generated schema for `operation`, `fieldId`/`field_id`, `tool`/`implementId`, `implementWidthM`, `speedKmh`, `trafficOverride` — `tools/input-schema-fallbacks.json#activate_work_order`/`#verify_field` carry these keys); `activate_work_order` (schema admits `machineId`, `attachmentId`, `operatorId`, `tool`, aliases); `configure_machine` (`tools/registry/machinery-configure.ts#configureMachineToolEntry:19-425`, schema admits `attachmentId`, `operation`, `tyrePressureKpa`, `implementWeightKg`, `ballastKg`).
- **Registration / availability:** all three single-registered in `TOOL_REGISTRY` with uniqueness asserted (`tools/registry.ts:432-441`); no state predicate; phase M/A/E; provider-visible.
- **Handler:** `createOperationWorkOrder` (`tools/registry-work-orders.ts:184-420`) sets `configuredAttachmentId` from `tool`/`implementId` at `:327-335,394`; activation weed gate at `tools/registry-work-order-activation.ts:522-560`; capability verdict `:561-570`; capacity/busy checks `:571-609`; binding stamp `:625-654`.
- **Engine mutation:** `createWorkOrder` (`engine/scheduler/work-orders.ts:375-394` record shape), `reserveWorkOrder`/`activateWorkOrder` (`:615-620`), machine attachment stamp (`:657-681`), order distance stamp (`:649-653`).
- **Scheduler / Night caller:** scheduler auto-dispatch uses the same `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-220`), trafficability gate (`engine/scheduler/index.ts:552,725`), productive-hours coupling to `machineWorkRateFactor` (`:600`), and completion hooks (`:1607-1618`).
- **Persisted state + invariants:** `state.workOrders` (operation `weed`, `machineId`, `operatorId`, `configuredAttachmentId`, `areaRateAcH`), `state.machinery.machines[].attachmentId`; `assertUnique(boundMachineIds(...))` at `engine/state/invariants.ts:842`.
- **Observation / alert:** `get_action_capacity` (`tools/registry/scheduler.ts:170+`), `get_work_order_resume`, work-order alerts naming `activate_work_order` from `engine/observe.ts` (documented `lat.md/tools.md:24`); no observation of row spacing or hoe-specific fit.
- **Ledger / NAV settlement:** no cash moves at bind time; fuel/wear post at execution (`engine/scheduler/index.ts#postWorkOrderCosts:1212-1246`).
- **Callers / rollback / duplicates / units:** `IMPLEMENT_INCOMPATIBLE`, `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`, `MACHINE_BUSY`, `OPERATOR_BUSY` return unchanged state; area rate derived from finite-positive geometry (`engine/physics.ts:33+`) but has no upper bound or catalog tie.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-003` — caller-forged capacity, catalog width unused (High).
- `RH-008` — power/capability gate skipped without explicit attachment (High).
- `RH-012` — no canopy/skill-sensitive injury and only crop-id row geometry (Medium).
- `RH-013` — implement double-booking untracked (Medium).
- `RH-006` — laid-up hoe remains bindable (High).
