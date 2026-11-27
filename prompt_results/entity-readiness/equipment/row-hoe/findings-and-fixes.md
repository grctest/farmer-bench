# Findings and fixes — `row_hoe`

All findings were formed source-first from the current `src/` tree; prior audits were used only to preserve finding IDs. Evidence labels: **S** = source-verified, **C** = committed-artifact, **R** = runtime-probed (none), **H** = historical. Counts: **Critical 1 / High 7 / Medium 6 / Low 4**. No runtime success is claimed.

---

## Critical

### RH-001 — `calibrate_equipment` with no `kind` mints condition and NAV for free (Critical, S)

**Location:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:64-75` — when `kindRaw.length === 0` the handler maps the machine through `withRecomputedResale(candidate, candidate.condition + 1)` with no cash posting, no worker hour and no cadence. `engine/machinery.ts#withRecomputedResale:286-298` recomputes `resaleValueCents` from the stable full-condition basis, and `engine/scoring.ts:461-462` sums that resale into NAV. `runner/dispatcher.ts#idempotencyKey:775-786` scopes the cache key to the round, so the same call in a later round is a fresh mutation. A condition-58 row hoe gains ~4000¢ of resale per call; no weeder/hoe `CalibrationKind` exists (`engine/calibration.ts#CALIBRATION_KINDS:35-40`), so the advertised calibration ritual cannot replace this legacy path.

**Fix:** Remove the no-kind branch from `calibrateToolEntry` (`tools/registry/machinery-logistics.ts:64-75`) and require `kind` via `REQUIRED_TOOL_ARGS.calibrate_equipment` in `tools/registry.ts:259-305`, returning `CALIBRATION_KIND_REQUIRED` with `validKinds: CALIBRATION_KINDS`. If a non-planter/sprayer/combine implement needs a ritual, add an explicit weeder kind with a published interval and priced worker hours; otherwise reject it explicitly. Optionally bound any condition touch-up to once per machine per day via a stamped `lastConditionTouchDay` checked in the handler.

- **Positive regression:** `calibrate_equipment(machineId:<hoe>, kind:'tyres')` on a fresh machine stamps `calibrationDays.tyres` and leaves condition unchanged; a worn row hoe cannot gain condition without a paid repair (`repair_machine`) or `runScheduledMaintenance`.
- **Negative regression:** `calibrate_equipment(machineId:<hoe>)` with no kind returns `VALIDATION_ERROR`/`CALIBRATION_KIND_REQUIRED`, state hash unchanged; repeating the call in later rounds cannot raise `resaleValueCents` or NAV.

---

## High

### RH-002 — Hoe identity at settlement is a caller string, not the bound machine (High, S)

**Location:** `engine/crop-operations.ts#applyFieldOperationCompletion:1055-1059` derives the weed tool solely from `(order.configuredAttachmentId ?? '').toLowerCase()`; `tools/registry-work-order-activation.ts:526-532` uses `configuredAttachmentId ?? machine.equipmentId`. A row hoe bought and bound as `machineId` with no `tool` argument therefore passes the hoe activation gate (`HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`) but settles as `weeder`, whose medium-weed efficacy is 0.55 instead of the hoe's 1.0 (`engine/application-constraints.ts#weedToolDecision:750-762`). `configuredAttachmentId` is set from an unvalidated `tool`/`implementId` string at `tools/registry-work-orders.ts:327-335,394`.

**Fix:** Derive the weed tool in `applyFieldOperationCompletion` from the bound machine's `equipmentId` and its stamped `attachmentId`/`configure.attachmentId`, resolving both against `catalog.equipment.machines`; only fall back to `configuredAttachmentId` after validating it exists in the catalog and is owned. Mirror the result used by `activate_work_order` into a single helper (e.g. `engine/application-constraints.ts#weedToolForOrder`) consumed by both gates, and echo any caller-supplied `tool` into `ignoredArgs` unless it resolves to an owned implement.

- **Positive regression:** activate a weed order with `machineId:<tractor>, attachmentId:<owned row_hoe>` on a medium-weed corn field → `weedSeedbank` falls by the hoe efficacy (×0.5) and the residue matches the activation decision.
- **Negative regression:** activate the same order with no `attachmentId` but `machineId:<row_hoe>` → either `IMPLEMENT_INCOMPATIBLE` (hoe is not a power unit) or the same hoe decision as activation; a caller-supplied `tool:'hoe'` with no owned hoe cannot upgrade weeder efficacy.

### RH-003 — Work-order capacity is caller-forged; the 6.1 m catalog width is unused (High, S)

**Location:** `tools/registry-work-orders.ts:316-326` builds the implement physics from `numberArg(input,'implementWidthM',6)` and `numberArg(input,'speedKmh',6)`; `engine/physics.ts#planOperation:33+` computes `areaRateAcH` from those values with only positive/finite checks; `engine/scheduler/work-orders.ts:445` persists `areaRateAcH` and `:847-863` converts hours to acres. Repository search finds `working_width_m` consumed only as `transportWidthM` (`tools/registry-work-order-activation.ts:876-879`), never as capacity. The catalog 6.1 m width and documented 8 kph travel (`engine/machinery.ts#SWITCH_TRAVEL_KMH:436`) therefore do not bound the pass.

**Fix:** In `createOperationWorkOrder` (`tools/registry-work-orders.ts:316-326`), resolve implement width and speed from the catalog entry of the bound machine/attachment (`machine.equipmentId`, `machine.attachmentId`, `order.configuredAttachmentId`), use catalog values before any caller value, clamp caller overrides to published bands, and echo overrides in `ignoredArgs`. Add the same resolution to zone planning (`tools/registry-work-order-zones.ts#planForZoneRequest:235-257`).

- **Positive regression:** a 40-acre weed order with a 6.1 m implement at 8 kph yields the engine-derived `areaRateAcH`, `timeHours` and `distanceKm`; two passes over the same field cannot complete in one tick by inflating arguments.
- **Negative regression:** `start_work_order` with `implementWidthM:10000` or `speedKmh:0` is rejected or clamped, `areaRateAcH` stays within the catalog-derived band, and under-capacity orders still queue rather than completing.

### RH-004 — `runScheduledMaintenance` charges full restoration, not 2% + 12000¢ (High, S)

**Location:** `engine/machinery-system.ts#runScheduledMaintenance:1151-1164` sets `appliedGain = 100 - machine.condition`, `partsCents = repairQuoteCents(fullConditionValueCents(machine), appliedGain, false)`, and `costCents = max(partsCents + 12000, machineMaintenanceCostCents(machine))`. `engine/machinery.ts#machineMaintenanceCostCents:166-172` is the published 2% + 12000¢ figure used as the *quote* in `tools/registry/machinery.ts:672`. For a condition-58 row hoe the Night debit is `400000×0.42 + 12000 = 180000¢` rather than `8000 + 12000 = 20000¢`.

**Fix:** Make `machineMaintenanceCostCents` the single authoritative service charge in `runScheduledMaintenance` (replace `:1152-1164` with the quoted cost and keep the condition restoration at `:1190-1195`), or, if full restoration pricing is intended, update the description at `tools/registry/machinery.ts:643-644` and the status quote at `:672` to return the same formula. Do not leave the tool quote and Night debit on different bases.

- **Positive regression:** a row hoe at condition 58 serviced at Night debits exactly `machineMaintenanceCostCents(machine) = 20000¢` (`repairs`/`cash`) and is restored to 100 with `lastServiceEngineHours` reset.
- **Negative regression:** a full-condition machine pays only the published 12000¢ floor; insufficient cash defers (`MAINTENANCE_DEFERRED`) with no partial debit and no condition change.

### RH-005 — `refuel` invents a tank and burn rate for a tractor-mounted implement (High, S)

**Location:** catalog `row_hoe` has `fuel_capacity_l: null` and `fuel_l_per_hour: null` (`catalog/data/equipment.json:599-624`). `engine/machinery-system.ts#fuelCapacityFor:407-413` correctly returns null, but `tools/registry/machinery-logistics.ts:240-243` falls back to `defaultFuelCapacityL()` = 100 L (`engine/machinery.ts#defaultFuelCapacityL:953-968`) and stamps `fuelCapacityL`/`fuelTankL` on the hoe. `fuelRateLPerHour` (`engine/machinery-system.ts:379-398`) falls back to 12 L/h for kind `weeder`, and `workOrderFuelBurnL` (`:432-455`) charges that burn. Because `applyMachineColdExposure:1087` only touches machines with `fuelTankL`, a refuelled hoe also starts taking tractor-style cold-soak damage that an unconfigured hoe never takes.

**Fix:** In `refuel` reject a machine whose catalog `fuel_capacity_l` is null with `NO_TANK`/`REFUEL_POWER_UNIT_REQUIRED` naming the tractor (`engine/machinery-system.ts#fuelCapacityFor` is the authority; do not call `defaultFuelCapacityL()` for a catalog-silent implement). Resolve burn from the power unit bound to the order (`order.machineId`) rather than the implement's `equipmentId`, and echo any caller `litres` for a tankless machine in `ignoredArgs`.

- **Positive regression:** refuelling a row hoe is refused with a specific code and unchanged state; refuelling the bound `utility_tractor_75` (70 L, 7 L/h) posts fuel and protects cold starts through the real tank.
- **Negative regression:** a bare hoe never acquires `fuelTankL`, never receives `FUEL_RESERVE_LOW`/cold-exposure damage, and no 100 L phantom tank appears in `get_machinery_status`.

### RH-006 — Lay-up is not a work gate and has no reverse transition (High, S)

**Location:** `tools/registry/machinery-logistics.ts#layUpToolEntry:705-810` charges 8500¢ and stamps `laidUp`, `layUpRequested`; `engine/machinery-system.ts#applyMachineLayUp:990-1057` re-stamps at Night. Repository search finds `laidUp` only in those writers plus `engine/observe-views.ts:1211`, `engine/observe-alerts.ts:931`, `tools/registry/machinery.ts:282` and `applyMachineColdExposure:1088`. It is absent from `engine/scheduler/capacity.ts#capacityResourcesForState:60-95`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:74-104`, `tools/registry-work-order-activation.ts:107-149` and `tools/registry/machinery-configure.ts`. No `laidUp:false`/un-lay tool exists. Shared tractor seam `UT75-007` (`historical`) records the same gap.

**Fix:** Add `!(machine.laidUp === true && machine.layUpYearIndex === state.clock.yearIndex)` to the serviceable predicates in `capacityResourcesForState` and `machineCapabilityVerdict`, return `MACHINE_LAID_UP` with `enablingTool: 'unlay_machine'` from the activation gate, and add a bounded `unlay_machine` tool that clears `laidUp`/`layUpRequested` without refunding the 8500¢. Clear the stamps at the spring year boundary so `layUpRequested` cannot re-fire a charge every year.

- **Positive regression:** a laid-up hoe is excluded from `get_action_capacity`, `activate_work_order` returns `MACHINE_LAID_UP`, and calling `unlay_machine` restores it as capacity with no extra cash movement.
- **Negative regression:** a fresh or already-unlaid hoe is never spuriously blocked; the same lay-up in one crop year is refused with `ALREADY_LAID_UP` and posts no second 8500¢ debit.

### RH-007 — `get_machinery_status` reports cold-start risk backwards (High, S/H)

**Location:** `tools/registry/machinery.ts:279-281` calls `coldStartFailureRisk(machine.winterDiesel !== true, freezing)`. `engine/machinery.ts#coldStartFailureRisk:998-1004` returns 0 for `winterDiesel === true` and 0.25 for false on a freezing day, so the readout is inverted; the live tick is correct (`engine/machinery-system.ts:182-185`). Preserved as `UT75-002` (`historical`) from the tractor audit; re-derived here from current source.

**Fix:** Change to `coldStartFailureRisk(machine.winterDiesel === true, freezing)` at `tools/registry/machinery.ts:281`, matching `engine/machinery-system.ts:184`.

- **Positive regression:** winter-diesel tractor on a freezing day → `coldStartRiskPct === 0`; summer diesel on a freezing day → 0.25 with `FUEL_GELLING_RISK`.
- **Negative regression:** a non-freezing day reports 0 regardless of grade; no false alarm for winter-grade fuel.

### RH-008 — Power/capability gate skipped unless an explicit `attachmentId` is supplied (High, S)

**Location:** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:108-140` checks a catalog-wide capability union and restricts per-machine capability checks to `spray`/`harvest`; `tools/registry-work-order-activation.ts#resolveMachineBinding:852-862` passes `requiredPowerHp: attachmentRec?.required_power_hp ?? null`, so a bare machine (including the 75 hp-requiring hoe with `power_hp: null`) binds with no power check. `configure_machine` has the same shape (`tools/registry/machinery-configure.ts:140-160`). A hoe can therefore be bound as the power unit of its own weed order; correctness depends on the caller naming a tractor plus attachment.

**Fix:** In `machineCapabilityVerdict`, resolve the bound machine's catalog entry and require `power_hp >= required_power_hp` of its stamped attachment for `tractor`-mounted implements, and require the catalog entry's `capabilities` to include the order operation; return `IMPLEMENT_INCOMPATIBLE` otherwise. In `resolveMachineBinding` and `configure_machine`, default `attachmentRec` to the machine's stamped `attachmentId` when the operation requires a tractor-mounted implement, so the power gate always fires.

- **Positive regression:** `machineId:<utility_tractor_75>, attachmentId:<row_hoe>` activates a `weed` order with `switchHours 0.5`, `switchKm 4`.
- **Negative regression:** `machineId:<row_hoe>` alone returns `IMPLEMENT_INCOMPATIBLE` with reason `implement needs 75 hp but the power unit offers unknown hp`; an underpowered tractor is likewise refused.

---

## Medium

### RH-009 — Used row-hoe mint overstates NAV at acquisition (Medium, S)

**Location:** `tools/registry/machinery.ts:438-445` stamps `fullConditionValueCents = used_price_cents` and `resaleValueCents = round(used_price × USED_MACHINE_CONDITION/100) = 121800¢` without hours/age depreciation or the 0.75 resale haircut applied by `engine/machinery.ts#realisticResaleValueCents:305-315` to every later sale. Shared tractor seam `UT75-010` (`historical`).

**Fix:** At `tools/registry/machinery.ts:441-445`, initialise the used machine through `withRecomputedResale` and then `realisticResaleValueCents` with `engineHours: 2000`, so the acquisition NAV equals the sale quote basis.

- **Positive regression:** a freshly bought used hoe's `get_machinery_status.saleQuoteCents` equals its minted `resaleValueCents`; NAV does not drop on the next tick purely from basis reconciliation.
- **Negative regression:** two used hoes with the same condition but 0 vs 2000 h do not carry the same NAV; haircut is applied exactly once.

### RH-010 — `lease_machine` never persists `leased: true` (Medium, S)

**Location:** `engine/state/land-state.ts:40` declares `MachineState.leased?`; `tools/registry/machinery.ts:785-811` builds the leased machine without it, and only the response data at `:821` says `leased: true`. `tools/registry/machinery-auction.ts:44-50` guards auction listing on `machine.leased === true`, so the guard is dead for a leased hoe. Sale proceeds are zero (`resaleValueCents: 0`, `fullConditionValueCents: 0` at `:793-794`), so this is a dead advertised gate rather than a cash mint.

**Fix:** Stamp `leased: true`, `leaseExpiryYearIndex` and `leaseExpiryDay` on the persisted machine at `tools/registry/machinery.ts:785-811`; clear them only through an explicit lease-end path or at expiry in the Night obligations pass.

- **Positive regression:** `list_machine_auction` for a leased hoe returns `LEASED_MACHINE` and leaves state unchanged.
- **Negative regression:** after lease expiry/return, the machine can be listed and settles from its real residual; no phantom lease flag blocks an owned hoe.

### RH-011 — `buildObservation` omits weed stage, row spacing, injury risk and hoe next-step (Medium, S)

**Location:** `engine/observe-views.ts#projectFieldBlocks:1275-1340` publishes trafficability, soil, crop stage and residue but no `weedSeedbank`, `weedStage`, row spacing or injury risk. `tools/registry/field-work.ts:590-630` publishes a noisy `weeds` estimate and generic advice (`spray or mechanical weeding pays`). `engine/observe-alerts.ts:1495-1550` lacks enabling tools for `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `NEEDS_RELIST`, `MACHINE_LAID_UP` and calibration codes.

**Fix:** Add bounded `weedStage`/`weedPressure` (from `weedStageFromSeedbank`), `rowCrop`/`rowSpacingM` where the seam exists, and `hoeInjuryRisk` to `projectFieldBlocks`; surface `nextEnablingTool` for a weed opportunity from `profit-opportunities.ts`. Extend `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:1495`) with the missing `code → tool` entries (`FUEL_RESERVE_LOW → refuel`, `MACHINE_COLD_EXPOSURE → lay_up_machine`, `NEEDS_RELIST → relist_machine_auction`, `CALIBRATION_* → calibrate_equipment`).

- **Positive regression:** `get_observation` on a medium-weed corn field reports `weedStage:'medium'`, row-crop fit and `start_work_order`/`activate_work_order` as the next enabling tools.
- **Negative regression:** no hidden seedbank value is published (only the staged band), and every enablingTool reference validates against `providerVisibleTools`.

### RH-012 — No canopy-closure timing and no skill-sensitive crop injury for hoeing (Medium, S)

**Location:** `engine/crop-operations.ts:1051-1090` books injury only when `weedToolDecision` refuses (hoe on non-row crop, mechanical on large weeds); no crop stage, canopy or operator skill enters the weed block. `engine/application-constraints.ts#isRowCrop:696-698` is a crop-id set; `rowSpacingM` exists only on realism zones (`engine/state/realism-contracts.ts:41`). `engine/scheduler/index.ts:206,263` has a single hired-hand skill floor, not graded injury.

**Fix:** Extend `weedToolDecision` with `cropStage`/`rowSpacingM`/`operatorSkill` inputs; derive them from `field.cropStand.stage`, the field/zone row-spacing seam and `operatorQualifiedForOperation` state at completion. Apply a bounded `sprayDamage`/stand penalty and reduced weed efficacy for a late pass after canopy closure or a low-skill operator, and expose the resulting risk in observation (`RH-011`). Refuse explicitly when no row geometry is known rather than assuming `isRowCrop`.

- **Positive regression:** an early, aligned, skilled hoe pass on medium weeds reduces seedbank with no injury; a late/low-skill pass reduces efficacy and books a positive `sprayDamage`.
- **Negative regression:** a broadcast crop or a closed canopy returns a specific refusal with enabling tool, and a no-op field without a row-crop stand is not silently treated as corn.

### RH-013 — Implement double-booking is untracked and unvalidated (Medium, S)

**Location:** `engine/scheduler/work-orders.ts#boundMachineIds:1317-1330` returns only `order.machineId`; `engine/state/invariants.ts:842` asserts uniqueness of that list only. `tools/registry-work-order-activation.ts:526-530,776-794` resolves `attachmentId` from a machine id or raw catalog id but never checks whether another order already uses that implement, whether it is owned, delivered, grounded or laid up. `configure_machine` (`tools/registry/machinery-configure.ts:68-88`) has the same ownership gap.

**Fix:** Persist the resolved implement as an owned `machineId` on the order (or resolve `configuredAttachmentId` to one at activation), add `boundAttachmentIds(orders)` to `boundMachineIds` coverage and `assertUniqueIds`, and check ownership/delivery/grounding/lay-up for the attachment in `resolveMachineBinding` and `machineCapabilityVerdict`.

- **Positive regression:** two simultaneous `weed` orders cannot bind the same owned row hoe to two tractors; the second gets `MACHINE_BUSY` with the order id.
- **Negative regression:** a catalog-only `attachmentId:'row_hoe'` with no owned hoe is refused `UNKNOWN_MACHINE`; a laid-up or grounded hoe cannot be attached.

### RH-016 — Yard repair skips the skill gate and 4 crew-hours when `workerId` is omitted (Medium, S)

**Location:** `tools/registry/machinery-repair.ts:84-116` runs the skill check only inside `if (workerId.length > 0 && workerId !== 'W-owner')`; `:200-216` applies `updateWorkerDay(..., hoursWorked: REPAIR_YARD_LABOUR_HOURS)` only when `worker !== undefined`. Omitting `workerId` gives the half-cash yard quote (`:193-196`) with no skill check and no labour charge, even though the description at `:38` advertises both.

**Fix:** Resolve the operator first (default `W-owner`) and enforce `skill >= 0.5` and injury/fatigue gates for every yard repair; for an owner-performed yard repair either charge the published crew-hour equivalent through the household labour seam or return `ENABLING_TOOL_REQUIRED: hire_worker` when no qualified hand exists. Keep the cash quote at half the dealer quote.

- **Positive regression:** yard repair with a skilled, rested hired hand debits half cash, consumes one spare part and 4 crew-hours with pay accrual.
- **Negative regression:** omitting `workerId` or naming a skill-0.4 hand returns `INSUFFICIENT_SKILL`/`NO_OPERATOR` with unchanged cash, inventory and machine state.

---

## Low

### RH-014 — `buy_machine`/`lease_machine` provider schemas omit the advertised `options` argument (Low, S)

**Location:** handlers read `options`/`optionIds`/`option_ids` (`tools/registry/machinery.ts:141-166`) and their descriptions advertise factory options (`:314,688`), but `tools/input-schema-fallbacks.json#buy_machine` and `#lease_machine` list neither key. `exportToolSchemas` (`tools/registry.ts:586-615`) therefore hides the path from providers; `configure_machine`'s schema does expose it.

**Fix:** Add `options`, `optionIds`, `option_ids` to both entries in `tools/input-schema-fallbacks.json` and regenerate the schema artifact via the sanctioned migration script.

- **Positive regression:** a provider can send `buy_machine(equipmentId:'row_hoe', options:['guidance_rtk_kit'])` and see the 120000¢ price adjustment and stamped weight.
- **Negative regression:** an unknown option id still returns `VALIDATION_ERROR` with unchanged state.

### RH-015 — Machinery notices lack named enabling tools (Low, S)

**Location:** `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495-1550` maps `MACHINE_BREAKDOWN` and service codes but omits `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `NEEDS_RELIST`, `MACHINE_LAID_UP`, `REPAIR_COMPLETED`, `MACHINE_DELIVERED` and the calibration codes emitted at `engine/machinery-system.ts:679-713,923-952,1042-1135`. `noticeEnablingTool:1551` therefore returns undefined.

**Fix:** Add the published `code → tool` entries (e.g. `FUEL_RESERVE_LOW → refuel`, `NEEDS_RELIST → relist_machine_auction`, `MACHINE_COLD_EXPOSURE → lay_up_machine`, calibration codes → `calibrate_equipment`) and keep `validateRegisteredToolReference` gating.

- **Positive regression:** a low-reserve notice appears as an actionable alert with `enablingTool:'refuel'` and a higher severity than passive notices.
- **Negative regression:** no unmapped tool name passes the enabling-tool integrity check.

### RH-017 — `lay_up_machine` hand-written schema rejects the documented `machine_id` alias (Low, S)

**Location:** `tools/registry/machinery-logistics.ts:714-720` declares `additionalProperties:false` with only `machineId`; `validateToolArgs` (`runner/tool-validation.ts:54-63`) validates raw args before `normalizeToolArgKeys` runs at the handler (`runner/dispatcher.ts:1384-1389`), so a snake_case caller is rejected before the alias can be mirrored.

**Fix:** Add `machine_id: { type:'string' }` to the hand-written schema (or switch the entry to the generated fallback schema with `TOOL_ARG_ALIASES` coverage) so validation and normalization agree.

- **Positive regression:** `lay_up_machine(machine_id:'M-001')` posts 8500¢ and stamps `laidUp`.
- **Negative regression:** an unknown property still returns `VALIDATION_ERROR` with unchanged state.

### RH-018 — Auction settlement does not re-check work-order binding (Low, S)

**Location:** `tools/registry/machinery-auction.ts:51-53` checks `boundMachineIds` at listing only; `settle_machine_auction` (`:121-307`) checks listing state, lien and machine existence but not whether the machine has since been bound to a work order. `sell_machine` does re-check at `tools/registry/machinery.ts:541-547`.

**Fix:** Add the same `boundMachineIds(state.workOrders).includes(listing.machineId)` guard to `settle_machine_auction` and `relist_machine_auction`, returning `MACHINE_IN_USE` with unchanged state.

- **Positive regression:** a free hoe is listed, bound to a `weed` order, then settlement is refused until the order is cancelled/completed.
- **Negative regression:** an unbound listing settles normally with cash posted once and the machine removed from the fleet.
