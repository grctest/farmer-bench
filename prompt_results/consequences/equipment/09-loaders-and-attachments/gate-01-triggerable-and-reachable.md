# Gate 1 - Triggerable and reachable

**Verdict: PARTIAL.** Every public loader-family tool is reachable, but several required misuse/overload/safety/defect consequences are only reachable when the caller volunteers an argument, and some have no live caller at all.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | `buy_machine` (44, M/A/E), `sell_machine` (45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7), `repair_machine` (46, `Type.Object` machineId/conditionGain 1..100/vendor/workerId/express), `repair_structure` (46.5), `schedule_maintenance` (47, E), `configure_machine` (47.5, M/A/E; accepts `attachmentId`, `headerId`, `subTask`, `actualLoadT`, `misuseOverride`, `tyrePressureKpa`, `options`, ...), `start_work_order` (10, M/A/E; `schemaWithExtraArgs` adds `requiredAttachmentId`, `attachmentKind`, `depthCm`, `passes`), `activate_work_order` (12), `calibrate_equipment` (69), `lay_up_machine` (72.8), `unlay_machine` (72.85), `refuel` (73, M/A/E), `register_infrastructure_asset` (59.91), `inspect_infrastructure_asset` (59.92), `repair_infrastructure_asset` (59.93), `get_infrastructure_status` (59.94, `*`), `get_structure_status` (59.95, `*`), `get_drainage_status` (60.01, `*`), `repair_tile` (60.02) |
| Registration/availability predicate | Registry entries are phase-gated (`M/A/E` or `*`) and filtered by `availableToolsForState` for domain prerequisites; no loader-specific registration predicate exists. Ownership/attachment/delivery/condition predicates live in the handlers (`resolveFleetBinding`, `machineCapabilityVerdict`). |
| Handler | `configureMachineToolEntry`; `start_work_order` invoke -> `createOperationWorkOrder`; `activate_work_order` -> `activateOperationWorkOrder`; `infrastructureToolEntries`; `machineryToolEntries`; `repairToolEntries`; `auctionToolEntries` |
| Engine mutation | configure: `machine.attachmentId`, `machine.configure.attachmentId/tyrePressureKpa/installedOptions/...`, order `switchHoursPending`/distance; construct: structure `condition`/`resaleValueCents`/`lastConstructWorkOrderId`/`constructReady`, or infrastructure `conditionPct`/`lastConstructWorkOrderId`; wear: condition/engineHours/resale; fuel: `fuelTankL`; service: `lastServiceEngineHours`/`odometerKm`/condition; fire: condition/`outOfService`/`readyTick`/`lastFireEventId` plus once-keyed ledger; storm/flood: condition/resale/event stamps |
| Scheduler/Night caller | `createSchedulerSystem` -> `runScheduler` (dispatch/advance); `createMachinerySystem` night pass (`runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure`, `settleMachineSpills`, fire ignition/settlement); `runNightAutomations` -> `advanceInfrastructureNight` |
| Persisted state | `machinery.machines[]` (condition, engineHours, fuelTankL, resale, `configure`, `attachmentId`, `outOfService`, `readyTick`, `calibrationDays`, `coldExposureCount`, `layUp*`, `lastFireEventId`, `spill`), `workOrders[]`, `structures[]`, `extendedSystems.infrastructure.assets[]`, `fields[].drainage.assetServiceFactor`, ledger |
| Observation/alert | Machine readiness rows (`grounded`, `coldStartRiskPct`, `available`, `enablingTool`), fuel reserve rows, `SERVICE_DUE`, `MAINTENANCE_*`, `MACHINE_FIRE`, `MACHINE_STORM_DAMAGE`, `INFRASTRUCTURE_FAILED*`/`INFRASTRUCTURE_INSPECTION_DUE`, paused-order alerts naming `repair_machine`/`activate_work_order`, `get_infrastructure_status`/`get_structure_status`/`get_drainage_status` |
| Recovery action | `repair_machine`, shop `openRepairJob`/`completeRepairJob`, `schedule_maintenance`, `refuel`, `configure_machine`, `repair_structure`, `repair_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_tile`, `unlay_machine`, `draw_machine_from_layup`, `respond_to_incident` |
| Buyer/disposal gate | `sell_machine`/auction refuse `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`; hammer is book x condition x hours x age x noise with reserve |
| Ledger/NAV settlement | purchase equipment/cash; scheduler `postWorkOrderCosts` fuel/repairs; service/repair/lay-up/cleanup once-keyed or state-guarded posts; NAV sums `machine.resaleValueCents` (machinery bucket, forced 0.75 haircut) and structure/asset condition |
| Exact source symbol(s) | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#loaderOverloadWearUpliftPct`, `#loaderTipHazardPct`, `#loaderHazardFires`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Evidence class | source-verified unless marked; catalog rows committed-artifact |

## Per-asset coverage decisions (prompt section 2)

| Asset | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `skid_loader` | Yes - wear, breakdown, fire, storm/flood condition loss | Yes - fuel draw, 100 h/500 km service, cold exposure, neglect uplift | Yes - construct order pauses; attachment shares order | Yes - no year reset of condition/hours/fuel/service | Partial - readiness/fuel/service/fire alerts; no attachment or tip alert | Yes - refuel, service, repair, parts/shop, fire cleanup | Yes - sale/auction/collateral on condition/hours; leased/liened/in-use refused | Yes - balanced ledger posts, NAV from recorded resale |
| `skid_loader_bucket` | Yes when configured/working - wear and hours are applied | Yes - but it wrongly gets its own 70 L tank, cold-start clock and 100 h service | Partial - can be bound as the power unit without the loader | Yes | Partial - no suitability or mount alert | Yes - `repair_machine` | Yes - sellable separately even while configured (stamp survives) | Yes |
| `skid_loader_blade` | Same as bucket | Same | Partial | Yes | Partial | Yes | Yes | Yes |
| `skid_loader_forks` | Same as bucket | Same | Partial - forks may grade when `subTask` is omitted | Yes | Partial - `WRONG_ATTACHMENT` only in the configure response | Yes | Yes | Yes |

No row is a cosmetic stamp: each has at least a wear/fuel/sale path. But the bucket/blade/forks rows are modelled as self-propelled power units, not implements, which is the central reachability defect (F-09-A02/F-09-A03).

## Reachability findings

- **Reachable:** purchase, configure stamps, construct order creation/activation/dispatch/completion, structure and infrastructure condition gain, repair, service, fuel, breakdown, fire, storm, flood, lay-up, sale, auction, lien refusal.
- **Reachable only by volunteer argument:** `constructAttachmentGate` runs only when `subTask` (or an operation literal named grade/dig/lift/carry) is passed to `configure_machine`. The generated provider schema for `configure_machine` declares neither `subTask`, `actualLoadT` nor `misuseOverride` (`input-schema-fallbacks.json`), and the closed machinery validation schema rejects undeclared keys, so overload and priced misuse are unreachable from the public surface; the suitability refusal is reachable through `operation: "grade"` but that same call then fails the capability check. No work-order tool stamps `subTask` or `actualLoadT` (`createOperationWorkOrder` stamps only `structureId`, `conditionGain`, `requiredAttachmentId`, `attachmentKind`; `start_work_order` has no such keys), so `machineCapabilityVerdict`'s loader branch (`constructEffect?.subTask !== undefined`) never runs from a public order.
- **Unreachable:** `loaderHazardFires` (no caller), loader tip/rollover injury constants and `loaderReturnToService` (no consumers), `recordMachineSpill` (no caller), and any construct quality/defect write (no such state exists).
- **Acquisition gate:** all four ids are absent from `starting_fleet`; construct begins only after buying the loader (3,000,000c) and optionally an attachment (150,000-180,000c) against 10,000,000c opening cash.

## Positive/negative scenarios

- Positive: after `buy_machine skid_loader` + `skid_loader_bucket`, `configure_machine` with `subTask: "dig"` succeeds and stamps `attachmentId`.
- Negative: with no owned loader, `start_work_order operation: "construct"` cannot bind any machine; `configure_machine` of a bucket is `UNKNOWN_MACHINE`.
- Negative: `configure_machine` with `subTask: "grade"` on the bucket returns `WRONG_ATTACHMENT`.
- Negative (bypass): the same order without `subTask` is accepted; a bucket bound as `machineId` alone is accepted as a construct power unit.
