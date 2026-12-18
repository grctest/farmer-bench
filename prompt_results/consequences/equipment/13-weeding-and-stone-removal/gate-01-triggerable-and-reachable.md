# Gate 1 - Triggerable and reachable

Whether public work-order/scouting/maintenance/Night paths reach every
skipped, delayed, mistimed, wet/frozen and breakdown case for all three
implements.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` (operation `weed`/`stone_pick`; scheduler domain, `M/A/E`), `activate_work_order`, `scout_field`, `get_field_status`, `buy_machine`, `configure_machine`, `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `clean_implement`, `lay_up_machine`, `unlay_machine`, `sell_machine`. Schemas are the registered provider schemas built around `start_work_order`'s extra args (`requiredAttachmentId`, `depthCm`, `passes`) and each hand-written tool schema. |
| Registration/availability predicate | `TOOL_REGISTRY` -> `availableToolsForState`: machinery domain is present from the opening fleet, so all entries are advertised in `M/A/E`; Night is non-interactive. Work binding is then gated by `machineCapabilityVerdict`. |
| Handler | `tools/registry/scheduler.ts#schedulerToolEntries` (`start_work_order`, `activate_work_order`); `tools/registry-work-orders.ts#createOperationWorkOrder`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `machinery-logistics.ts#calibrateToolEntry`; `machinery-repair.ts#repairToolEntries`; `machinery.ts#machineryToolEntries`. |
| Engine mutation | `crop-operations.ts#applyFieldOperationCompletion` (weed and stone branches); `application-constraints.ts#mechanicalSeedbankAfter`, `#weedPassTimingOutcome`, `#weedToolDecision`, `#weedResistanceForOrder`; `soil.ts#advanceWeedSeedbank`; `machinery-system.ts#createMachinerySystem` (wear, breakdown, fire); `crop-completion-harvest.ts#postHarvestLedger` (rock damage). |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` dispatches orders and commits zones; `machinery-system.ts#createMachinerySystem` runs the Night wear/fire/lay-up/spill passes; `agronomy.ts#createAgronomySystem` runs the Night weed-seedbank growth and weed-charge settlement. |
| Persisted state | `field.stoneLoad` (0..3), `field.weedSeedbank` (0..1), `field.weedResistance`, `field.sprayDamage`, `field.compaction`, implement `condition`/`engineHours`/`calibrationDays`/`lastCleanout*`/`spill`, `workOrders`, `ledger`, `notices`. |
| Observation/alert | `observe-alerts.ts#weedManagementAlerts` (seedbank, resistance, carryover); `observe-views.ts` field status stone load/ceiling/bruise risk and weed stage/hoe injury; `get_machinery_status` condition/service/calibration/lay-up/cold; `get_upkeep` reserve proxy. |
| Recovery action | Another pass; `spray_field`/treatment charge; `repair_machine`; `schedule_maintenance`; `manage_sprayer clean`; `manage_shop`; `lay_up_machine`/`unlay_machine`; `activate_work_order` after a pause. |
| Buyer/disposal gate | Harvest lot stone dockage/quantity and grade; `market-sale-paths.ts#settledLotPriceCents` at every outlet; donation/lien/collateral gates. |
| Ledger/NAV settlement | Weed ladder charge at Night (`agronomy.ts#weedCompletionCharges` -> `agronomy-charges.ts#settleAgronomyCharges`); work-order fuel/wear (`scheduler/index.ts#postWorkOrderCosts`); repair once-keyed; harvest rock damage; NAV through `scoring.ts#environmentalQualityBreakdown`. |
| Exact source symbol | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/agronomy.ts#advanceWeedSeedbank` call site. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

- Reachable: whole-field `weed` and `stone_pick` orders, skipping (never booking),
  delayed/queued/paused orders (`scheduler/carry-over.ts`), mistimed passes
  (`WEED_TOO_LARGE_FOR_MECHANICAL`, `CANOPY_CLOSED`, `HOE_NON_ROW_CROP`,
  `ROW_SPACING_MISMATCH`), wet/frozen conditions (stone compaction; frozen pause
  in the machinery pass), and breakdown/fire via `rollBreakdown` and
  `rollMachineFireIgnition`.
- Not reachable: depth/tine calibration for the scoped implements
  (`calibrationKindsForMachine` returns `[]`; no weed/stone branch in
  `applyCalibrationConsequences`); paid implement cleaning for `weeder`/
  `stone_picker` (`CLEANABLE_KINDS` is tillage/planter); and the machine spill
  chain (`recordMachineSpill` has no caller).
- Wrongly reachable: `stone_pick` without the `stone_picker` implement
  (see F-13-04).
