# Stage 2 — Work enabled and compatibility

**Stage verdict: Partially functional.** `configure_machine` enforces the 75 hp floor and charges 0.5 h attach time when it is explicitly used, but work-order activation/scheduler binding does **not** require the planter to be attached or the tractor to meet 75 hp, and an incompatible activation is *queued* rather than rejected. All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| `checkMachineConfigure` enforces `required_power_hp` and `plant` capability, returns `IMPLEMENT_INCOMPATIBLE` with a reason | `src/farmbench/engine/machinery.ts:463-524` `checkMachineConfigure` (power block 483-497, capability 498-509) | source-verified | Executed |
| HP check only fires when `nextAttachmentId` is supplied | `machinery.ts:483-497`; caller `tools/registry/machinery-configure.ts:143-153` and `tools/registry-work-order-activation.ts:852-862` via `resolveMachineBinding:776-794` | source-verified | Reachable (F-03) |
| Attach/switch time 0.5 h + 8 kph travel | `machinery.ts:431-437` `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`; `machinery.ts:510-523` | source-verified | Effective |
| `configure_machine` stamps attachment/header and charges switch time to the bound order | `tools/registry/machinery-configure.ts:22-25` (entry), `140-160` (check), `247-264` (weight), later stamping block | source-verified | Executed |
| Scheduler/activation shared capability gate checks condition, out-of-service, delivery, fleet capability and harvest header only — **not** power or attachment | `src/farmbench/engine/scheduler/machine-capability.ts:68-219` `machineCapabilityVerdict` | source-verified | Reachable (F-03) |
| Incompatible activation is queued with `queuedReason`, not rejected | `tools/registry-work-orders.ts:1517-1529` `maybeActivateCropWorkOrder` | source-verified | Observable / Reachable (F-03) |
| No seed → no order: `requireSeedInventoryForPlantOrder`/`consumeSeedInventoryForPlantOrder` gate before activation | `tools/registry-work-order-planting.ts:1046-1058` | source-verified | Reachable |
| One `plant` tool surface: `plant_field` creates the plant work order; no second `plant` registry entry | `tools/registry/field-work.ts:88-112`; global uniqueness assertion `tools/registry.ts:432-441` | source-verified | Exposed |

## End-to-end trace

1. **Public tool / action + exact schema.** `plant_field` (`tools/registry/field-work.ts:88-112`), domain `field_work`, action `plant`, phase `*`; required alternatives `plant_field: [['field_id','fieldId'],['crop','cropId','crop_id'],['seed_units','seedUnits']]` at `tools/registry.ts:262-266`, closed validation schema at 414-427. `configure_machine` (`tools/registry/machinery-configure.ts:22-25`), domain `machinery`, phase `M/A/E`, accepts `attachmentId`, `implementWeightKg`, `options`.
2. **Registration / availability predicate.** `fieldWorkToolEntries` and `machineryToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts:113-193`, `380-429`); dispatcher enforces phase/prerequisite/availability (`runner/dispatcher.ts:937`, `1073-1089`, `481`).
3. **Handler.** `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:385-1123`) validates field/crop/seed, builds `plant_crop` effectData (887-912), gates seed (1046-1058), then `maybeActivateCropWorkOrder(..., {requireRunnable:true})` (1059-1061). Activation is attempted in `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:60`, shared gate at 563, power check at 852-869 only when an attachment is named).
4. **Engine mutation.** `createOperationWorkOrder` persists a `WorkOrderState` with `areaRateAcH` from the plan (`tools/registry-work-orders.ts:316-326`, `engine/scheduler/work-orders.ts:445`); activation binds `machineId`/`operatorId`, may stamp `attachmentId` and charge switch time.
5. **Scheduler / Night caller.** `runScheduler` (`engine/scheduler/index.ts:598-620`) checks the machine is serviceable, derives productive hours with `machineWorkRateFactor(machine.condition)`, and advances acres. `machineCapabilityVerdict` is reused by auto-dispatch (`engine/scheduler/machine-capability.ts:68-219`).
6. **Persisted state + invariants.** Work orders must bind a machine and operator at the invariant hub (`engine/state/invariants.ts:462-465`); bound machine ids are unique (842).
7. **Observation / alert.** `buildObservation` surfaces proposed work orders as `work_order` alerts naming `activate_work_order` (`lat.md/tools.md:23-24`; `engine/observe.ts:179-185`), and `get_machinery_status` exposes `attachmentId`.
8. **Ledger / NAV settlement.** Switch time/attachment does not itself post cash; wear/fuel costs post in the machinery scheduler path (stage 5/6).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Single `plant_field`; unique-name assertion prevents shadow registration. |
| Reachable | **Partial** | Seed/cash gates are live, but a tractor without an explicit `attachmentId` bypasses the 75 hp floor (F-03). |
| Executed | **Partial** | `plant_field` → work order is live; incompatible activation becomes `QUEUED` (F-03). |
| Effective | **Partial** | Attach time charged only when a configure/activation stamp actually changes. |
| Observable + recoverable | Pass | `queuedReason` and `enablingTool:'activate_work_order'` disclose the next step. |
| Settled + durable | Pass | Machine/order state guarded by invariants. |
| Repeatable + economical | Pass (technical) | A rejected/queued order mints no stand; not runtime-replayed. |

**Stage finding links:** F-03 (High), F-10 (Low, symbol location).
