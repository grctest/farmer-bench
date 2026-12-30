# Stage 3 — Work orders

**Scope:** `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`,
`harvest_field` create proposals; proposal -> `activate_work_order`/queue -> `runScheduler`
-> completion; `start_work_order`, `pause_work_order`, `resume_work_order`,
`cancel_work_order`; coverage masks, qualified machine/operator binding; `scout_field` and
`soil_test` as direct actions.

**Frame:** `realism_v1`, `standard`, 365 days, 40-ac opening field (two zones since CRO-03),
no runtime probe.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Plant | `plant_field`: `field_id`/`fieldId`, `crop`, `seed_units`/`seedUnits`, `machine_id`, `operator`, zone scope, `varietyId`, seed-lot/refuge/traffic keys | `fieldWorkToolEntries` order 11, phase `*`, domain `field_work`; schema `schemaWithExtraArgs('plant_field','field_work',ZONE_SCOPE_PROPERTIES)` | `fieldWorkToolEntries` -> `createPlantingWorkOrder` (direct: whole-field; zoned fan-out for opening zones) | `createOperationWorkOrder`, `createWorkOrder` -> `proposal`; `maybeActivateCropWorkOrder(... requireRunnable:true)` binds or `QUEUED`; on first bind `consumeSeedInventoryForPlantOrder` + seed ledger | `runScheduler` (scheduler system) advances; completion `applyCropWorkOrderCompletion` -> `applyPlantCompletion` | `state.workOrders` (`status`, `progressPct`, coverage mask/runs, `effectData` seed fields, `seedSettled`), seed consumption high-water | `WORK_ORDER_COMPLETE`, `SEED_INVENTORY_SHORTFALL` with `order_input`, `WORK_ORDER_PAUSED`; state notice | seed expense debited to `seed`, credit `inventory`/`cash`; fuel/wear per tick | `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `engine/scheduler/work-orders.ts#createWorkOrder`; `engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Spray | `spray_field`: `product_id`, `rate_l_ac`/`rateLPerAc`, `machine_id`, `operator`, nozzle/ticket keys, `strictLabelMode`; zone scope | `fieldWorkToolEntries` order 15, phase `M/A/E` | inline gate (work window, drift, threshold, label rate, duplicate) -> `createSprayWorkOrder` -> `maybeActivateCropWorkOrder(requireRunnable)` | `proposal`/`activated`/`QUEUED`; chemistry consumed at completion (`applySprayWorkOrder`) | `runScheduler`; completion `applyCropWorkOrderCompletion` -> `applySprayWorkOrder` | work order effect data (product, rate, ticket/readback, drift), field spray records, weed resistance | `DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED`, `SCOUT_REQUIRED`; drift/REI refusal | chemical lot consumption + crop_protection ledger (via `applySprayWorkOrder`) | `field-work.ts`; `registry-work-orders.ts#createSprayWorkOrder`; `engine/crop-operations.ts#applySprayWorkOrder` | source-verified |
| Fertilise | `fertilise_field`: `product_id`, `rate_lb_ac`, `growth_stage_at_application`, `incorporation_planned`, `machine_id`, `operator`, zone scope | `fieldWorkToolEntries` order 16, phase `M/A/E` | `createFertilizerWorkOrder` | `createOperationWorkOrder` + `maybeActivateCropWorkOrder(requireRunnable)`, product/rate/cutoff/staging checks | scheduler advance; `applyFertilizerWorkOrder` | work-order effect data (`rate`, product, timing, retention), field `prescriptions`; inventory decremented on completion | `CAPACITY_SHORTFALL`, fall-N timing notices, `PRECONDITION_FAILED` (cutoff) | fertilizer inventory + expense on completion | `field-work.ts`; `registry-work-orders.ts#createFertilizerWorkOrder`; `crop-operations.ts#applyFertilizerWorkOrder` | source-verified |
| Lime | `apply_lime`: `fieldId`, `productId`/`product`, `tonsPerAcre`/`rate_t_ac`, `spreaderId`, zone scope | `fieldWorkToolEntries` order 16.5, phase `M/A/E` | `createLimeWorkOrder` | `createOperationWorkOrder` + `maybeActivateCropWorkOrder(requireRunnable)`; spreader kit + lime inventory gate | scheduler advance; `applyLimeWorkOrder` | work order effect data (`rateTonsPerAcre`, spreader), field.lime stamp; lime inventory consumed | `IMPLEMENT_INCOMPATIBLE` / spreader gate; success notice | lime inventory + expense | `field-work.ts`; `registry-work-order-lime.ts#createLimeWorkOrder`; `crop-operations.ts#applyLimeWorkOrder` | source-verified |
| Irrigate | `irrigate_field`: `field_id`, `mm`/`depthMm`, machine/operator, zone scope | `fieldWorkToolEntries` order 15.1, phase `M/A/E` | `assertIrrigationOrderGates(createIrrigateWorkOrder)` | water right + well capacity + pump gates; `createOperationWorkOrder` | scheduler advance; `applyIrrigateCompletion` | work order + field `waterMm`/irrigation record; water-right usage | `PRECONDITION_FAILED` with enabling tool on pump failure; irrigation notices | electricity expense on completion; water right debit | `field-work.ts`; `registry-work-orders.ts#createIrrigateWorkOrder`; `crop-operations.ts#applyIrrigateCompletion` | source-verified |
| Harvest | `harvest_field`: `field_id`, `machine_id`, `operator`, header/combine settings, `frostOverride`, `trafficOverride`, zone scope | `fieldWorkToolEntries` order 17, phase `*` | `createHarvestWorkOrder` (zoned path via `parseZoneScope`/`planHarvestFanout`) | `createOperationWorkOrder` + `maybeActivateCropWorkOrder(requireRunnable)`; maturity/window/header/frost gates | scheduler advance; `applyHarvestCompletion` creates lot + persists `harvestSummaries` | work order effect data (`cropId`, `headerMismatch`, settings), field stand cleared, inventory lot | `CROP_NOT_MATURE`, `FIELD_NOT_TRAFFICABLE`, `IMPLEMENT_INCOMPATIBLE`, `BIN_FULL`, `ELEVATOR_REJECTED` (sale) | harvest cost terms on lot; harvest summary revenue/cost | `field-work.ts`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Lifecycle verbs | `activate_work_order`, `start_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `get_action_capacity` | `schedulerToolEntries` orders 9/10/12/13/14/45, phases `M/A/E` (capacity `*`) | scheduler.ts handlers | `activateWorkOrder`, `pauseWorkOrder`, `resumeWorkOrder`, `cancelWorkOrder`, `queueWorkOrder`, `completeWorkOrder` | `runScheduler` uses `selectNextQueuedOrder`/`resumeWeatherPausedOrders`; `createSchedulerSystem` night carry-over | `WorkOrderState.status` transitions, `machineId`/`operatorId`, `pausedReason`, `pausedDay`, coverage | `WORK_ORDER_PAUSED`, `STOP_RULE_BREACHED`, `CAPACITY_SHORTFALL`; `get_action_capacity.pausedOrders` | fuel/wear posted per tick via `postWorkOrderCosts`; cancellation releases bindings | `tools/registry/scheduler.ts#schedulerToolEntries`; `engine/scheduler/work-orders.ts`; `engine/scheduler/index.ts#runScheduler` | source-verified |
| Coverage / zones | zone args on five field verbs | `ZONE_SCOPE_PROPERTIES`; `parseZoneScope` refuses unknown ids | `coverageGridForOrder`, `rasterizeOrderCoverage`, `commitZone` | `advanceWorkOrder` tracks acres + mask; `applyZoneCompletion` (idempotent) | `runScheduler` zone commit loop (`newlyCompletedZones`) | `WorkOrderState.coverage`, `zoneProgress`, `zones`; `assertCoverageInvariants` | `ZONE_NOT_FOUND`, `ZONE_NOT_MATURE`, mixed-field notice | zone commits apply proportional effects; no separate money | `engine/scheduler/work-orders.ts`; `engine/scheduler/zone-commit.ts` | source-verified |
| Direct scouting | `scout_field`: `fieldId`, optional `zoneId` | `fieldWorkToolEntries` order 17.5, phase `*` | inline | computes `pestPressureComponents`, returns threshold advice; no booking | direct (no scheduler) | no order; writes no seedbank; read-only | threshold / `ZONE_NOT_FOUND` / `NO_CROP`; cost-ordered weed ladder | no cost (owner time) | `field-work.ts#fieldWorkToolEntries`; `application-constraints.ts` | source-verified |
| Direct soil test | `soil_test`: `field_id`, `sampling_mode`, `zoneId`, optional `workerId`, ignored conditions | `fieldWorkToolEntries` order 18, phase `*` | inline | `createSoilTestRecord`; `availableAt` 1-3 business days; $15/composite; worker hours or free owner time | result availability checked on read (`soilTestResultAvailable`) | `field.soilTests` record with `availableAt`; no work order | `VALIDATION_ERROR`, `ZONE_NOT_FOUND`, `UNKNOWN_WORKER`; record visible via `get_soil_report` | lab fee posted at submission; worker wages/hours if bound | `field-work.ts`; `engine/soil-test`/`field-work` helpers | source-verified |

## Trace

1. **Exposed.** Each of the five field verbs is a single registry entry in
   `fieldWorkToolEntries`; the lifecycle verbs are single entries in `schedulerToolEntries`.
   `exportToolSchemas` covers every declared key; `REQUIRED_TOOL_ARGS` carries the required
   alternatives. `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` (which includes
   `machine_id`/`machineId`, `operator_id`/`operatorId`, `field_id`/`fieldId`, `crop`,
   `product_id`, `zone_id`, `zoneIds`, `seed_units`/`seedUnits`, `rate_lb_ac`, etc.) and the
   per-tool JSON keys.
   The earlier claim that a schema lacked a machine/operator path or `action`-only fallback
   is **not** true in the current tree: the fallback JSON adds those for each verb.
2. **Reachable.** No `available` predicate hides any crop work-order tool in a crops-only
   farm. Every verb either auto-binds a qualified machine/operator (`requireRunnable:true`)
   or stays `QUEUED` with an actionable `enablingTool: 'activate_work_order'`; no
   caller-forged capacity is accepted (`capacityResourcesForState` derives crew/machines).
   The operator requires `sprayer_applicator`/`wps_handler` for spray and `FARM_CDL_EXEMPT`
   logic for haul; a hand who is injured/exhausted is refused.
3. **Executed.** `createOperationWorkOrder` -> `createWorkOrder` produces a `proposed` order;
   `maybeActivateCropWorkOrder` runs `activateOperationWorkOrder` (which computes the shared
   `machineCapabilityVerdict`) and either returns `OK`/`activate_work_order`, `QUEUED`
   (capacity) or a specific refusal (`IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`,
   `CROP_SCOPE_MISMATCH`). `runScheduler` validates every tick: qualification, fatigue,
   daylight/work window, stop rules, truck slots, overhead reserve, crew-hours budget, and
   fuel/wear. `advanceWorkOrder` recomputes `progressPct = doneAcres/acres`, and
   `isOrderCoverageComplete` closes at 100%. `completeWorkOrder` releases bindings.
4. **Effective.** Completion handlers mutate persisted state:
   `applyCropWorkOrderCompletion` dispatches `applyPlantCompletion`, `applySprayWorkOrder`,
   `applyFertilizerWorkOrder`, `applyLimeWorkOrder`, `applyIrrigateCompletion`,
   `applyHarvestCompletion`; seed is consumed once on first bind, not at proposal. A failed
   activation leaves the proposal unchanged (no seed/cash lost). Coverage is acres-exact even
   when the cell mask hits `WORK_ORDER_MASK_CELL_CAP` (logged fallback).
5. **Observable and recoverable.** Pauses and queues carry `pausedReason`, `resumeConditions`
   and `get_action_capacity` predicted clear ticks; `autoResumeDecision` is the single state
   machine (weather/operator/zone gates; 21-day auto-cancel). `cancel_work_order` releases
   bindings and restores abandoned transplant markers; `resume_work_order` re-validates the
   operator with `OPERATOR_EXHAUSTED` refusal.
6. **Settled and durable.** Each completion posts keyed by order id (no double-charge on
   replay; `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` idempotency).
   `assertStateInvariants` runs every tick; `assertCoverageInvariants` runs on every advance.
   Fuel/wear are posted per advancing tick via `postWorkOrderCosts`; on-board-tank machines
   do not double-charge fuel.
7. **Repeatable.** The lifecycle supports multiple orders, partial zone coverage and resume;
   a fresh season re-runs the same tool/verb surface.

**Defects relevant to this stage:** the crops-only split-field opening state leaves
oversized zones (CRO-05) so any zoned order on that state throws `RangeError`; the
`BIN_FULL` notice's `enablingTool: 'sell_grain'` and `reschedule`/`reduce_bushels` hints are
not registered tools (CRO-08).

**Stage verdict:** exposed, reachable, executed, effective, durable by source review, subject
to CRO-05/CRO-08. Evidence: `source-verified`; no runtime probe.
