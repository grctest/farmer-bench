# Stage 2 — Work enabled and compatibility

**Stage verdict:** Partially functional. `construct` work orders can be created and bound to the loader, consume hours/fuel/wear, and complete — but they produce **no persisted structure effect** (`SL-001`), binding is fleet-wide rather than per-machine (`SL-003`), and no skid-loader attachments exist in the catalog (`SL-004`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `construct` is an equipment operation and a work-order operation | `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8-29`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-42` | source-verified | Exposed | Pass |
| `start_work_order` accepts operation `construct` | `tools/registry/scheduler.ts#start_work_order:272-286`; `tools/registry-work-orders.ts#createOperationWorkOrder:184-420` | source-verified | Reachable / Executed | Pass with defect — requires a `fieldId` (`:192-196`); no `structureId` path exists anywhere in work-order tools (`SL-001`) |
| `activate_work_order` binds machine + operator | `tools/registry/scheduler.ts#activate_work_order:291-353`; `tools/registry-work-order-activation.ts:563`; `engine/operatorQualifiedForOperation:239-307` (`construct: 'machine_operator'` at scheduler/index.ts:227) | source-verified | Executed | Pass |
| Per-machine `construct`-only binding | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` (fleet-wide set `:108-118`) | source-verified | Effective | **Fail** (`SL-003`) — any catalog capability anywhere admits any machine; per-machine check only for spray/harvest (`:122-140`) |
| `checkMachineConfigure` binds loader only to construction work | `engine/machinery.ts#checkMachineConfigure:463-524`; caller `tools/registry/machinery-configure.ts:143-153` | source-verified | Effective | **Fail** (`SL-008`) — operation check is gated on optional caller `operation` and optional `implementCapabilities` (`:498-509`) |
| Attachment switch 0.5 h, 8 kph travel, distinct states | `engine/machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`; `tools/registry/machinery-configure.ts:366-391` | source-verified | Effective | **Fail** (`SL-004`) — `switchHours` returned in `data` only; only `switchKm` added to a bound order's distance; no engine-hour deduction. Catalog has zero bucket/blade/fork entries (`catalog/data/equipment.json:410-435`) |
| Bound construct order changes structure condition, not just notice | `engine/scheduler/index.ts:1611-1692`; `engine/crop-operations.ts#applyFieldOperationCompletion:1000+` (no `construct` branch); `engine/scheduler/work-orders.ts#completeWorkOrder:1100-1112` | source-verified | Effective | **Fail** (`SL-001`) — completion releases bindings only; no structure read or write |
| Non-construction job refused | `machine-capability.ts:108-118`; `operatorQualifiedForOperation` | source-verified | Effective | **Fail** (`SL-003`) — no per-machine refusal; the loader can bind e.g. `till` |

## Full end-to-end trace

- **Public tool / exact schema:** `start_work_order` (`action: start`, `phase: M/A/E`), generated schema includes `operation`, `fieldId`/`field_id`, `machineId`, `operatorId`/`operator_id`, `acres`, `trafficOverride`-adjacent keys — `input-schema-fallbacks.json#start_work_order`; `activate_work_order` (`action: activate`, `phase: M/A/E`, schema `#activate_work_order`); `configure_machine` (`action: configure`, `phase: M/A/E`, schema admits `attachmentId`, `ballastKg`, `tyrePressureKpa`, `operation`, `options` — `#configure_machine`). Validation via `runner/tool-validation.ts#validateToolArgs`; alias normalization via `tools/registry-types.ts#normalizeToolArgKeys` at `runner/dispatcher.ts:1387`.
- **Registration / availability:** one entry each in `TOOL_REGISTRY` (`registry.ts:380-429`, uniqueness `:432-441`); `providerVisibleTools:520-522` visible; `availableToolsForState:498-517` no machinery predicate; work orders require a field to exist (`registry-work-orders.ts:192-196`).
- **Handler:** `start_work_order` → `createOperationWorkOrder` (validates operation in `WORK_ORDER_OPERATIONS`, field, acres, effectData) → `createWorkOrder` (`work-orders.ts:378`); `activate_work_order` → `activateOperationWorkOrder` → `machineCapabilityVerdict`; `configure_machine` → `checkMachineConfigure` then stamps `attachmentId`/`configure.attachmentId` (`machinery-configure.ts:315-334`).
- **Engine mutation:** `state.workOrders` gains a `construct` order (`:375-419`); activation binds `machineId`/`operatorId`; scheduler progress calls `applyMachineWear` (`scheduler/index.ts:1597-1608`) and `workOrderFuelBurnL` (`:1566-1585`); `configure_machine` stamps attachment/ballast/tyre keys.
- **Scheduler / Night caller:** `createSchedulerSystem` runs in the canonical tick order (`engine/tick.ts:30,35`; `engine/systems.ts:142,147,166,192`); `runScheduler` at `scheduler/index.ts:1538`; completion hooks `:1611-1692`; `applyFieldOperationCompletion` (`crop-operations.ts:1000`) has no `construct` case.
- **Persisted state + invariants:** work-order ids/machine bindings unique (`engine/state/invariants.ts:795,842`); `effectData.kind` coupling checked at hub; machine condition/resale safe integers (`:896-906`). No structure fields are written by this loop.
- **Observation / alert:** `get_machinery_status` exposes `attachmentId`; observation work-order diagnostics expose `operatorQualified`, `machineHoursUntilService` (`observe-views.ts:1020-1043`); breakdown/resume alerts name `repair_machine` + `activate_work_order` (`lat.md/tools.md`, `observe-alerts.ts`).
- **Ledger / NAV settlement:** fuel and wear costs posted by `postWorkOrderCosts` (`scheduler/index.ts:1579-1585`); no structure resale or condition entry is produced by a construct order.
- **Callers / rollback / duplicates / units:** all rejection branches return unchanged `state`; ID `WO-${length+1}` built from list length (`registry-work-orders.ts:376`) but no duplicate-work-order proof beyond that; no runtime probe.

## Finding references

- `SL-001` (Critical) — construct work orders have no completion effect and cannot target structures.
- `SL-003` (High) — fleet-wide capability gate defeats per-machine scope.
- `SL-004` (High) — no catalog loader attachments; 0.5 h switch cost not charged.
- `SL-008` (Medium) — optional `operation` lets a mismatched attachment bind.
