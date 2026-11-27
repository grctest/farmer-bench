# Findings and fixes — chisel plow (12 ft)

All findings are **source-verified** from current `src/`. None depends on a runtime probe. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable), Medium (partial mechanic, hidden state, friction), Low (localized schema/doc drift).

## Summary

| ID | Severity | One-line defect |
|---|---|---|
| CP12-001 | Critical | `calibrate_equipment` with no `kind` mints +1 condition/resale/NAV per call, free and repeatable |
| CP12-002 | Critical | A `till` order binds any serviceable machine and runs with no plow attached and no 150 hp check |
| CP12-003 | High | Plow condition never changes soil effect or work rate; only the bound power unit's condition is read |
| CP12-004 | High | No till depth or pass-count setting exists; fixed policy multipliers decide residue/compaction |
| CP12-005 | High | Wear/breakdown/fuel/cold risk hit `order.machineId`, not the attached plow |
| CP12-006 | High | Lease return never implemented; `leased` flag is not stamped on stored state, so the auction guard is dead |
| CP12-007 | High | Yard repair half-cash bypasses the skill floor and 4 crew-hours when `workerId` is omitted |
| CP12-008 | High | `schedule_maintenance` preview understates the Night settlement charge by an order of magnitude |
| CP12-009 | Medium | 0.5 h attach/switch time is reported but never charged; only distance is incremented |
| CP12-010 | Medium | `refuel` manufactures a 100 L tank for the tractor-drawn plow despite `fuel_capacity_l: null` |
| CP12-011 | Medium | 500 km service trigger is dead in `standard` (odometer is realism-only) |
| CP12-012 | Medium | Forced-work ×1.5 wear multiplier is skipped for the normal top-level `trafficOverride` |
| CP12-013 | Medium | Lay-up protection and cold-exposure state do not survive the year boundary |
| CP12-014 | Medium | Cold-start risk is unreachable for the plow without the phantom-tank defect |
| CP12-015 | Low | `lease_machine` generated schema omits the factory-option args its description advertises |
| CP12-016 | Low | `calibration.ts` `@intentional-unwired` header is stale/overbroad |

---

## CP12-001 — Critical — Free, repeatable condition/NAV mint via `calibrate_equipment` without `kind`

**Source.** `src/farmbench/tools/registry/machinery-logistics.ts:64-74` applies `withRecomputedResale(candidate, candidate.condition + 1)` with no cash posting, no labour path, no calibration-day stamp, and no per-machine/day guard. `src/farmbench/engine/machinery.ts:286-297` recomputes `resaleValueCents` from the stable full-condition basis, so each call raises NAV by `fullConditionValueCents/100`. The dispatcher idempotency key (`src/farmbench/runner/dispatcher.ts:775-793`) is scoped by round (`native:${roundsUsed}:${digest}`) or caller-supplied `callId`; identical args in a later round, or a changed `callId`, execute again. For the opening fleet unit (full-condition basis 1,000,000¢ from 600,000¢ at condition 60) 40 calls raise resale from 600,000¢ to 1,000,000¢ for zero cash.

**Fix.** In `calibrate_equipment` (`machinery-logistics.ts:50-74`), require `kind` (or an explicit `action: 'touch_up'`) for the condition bump; charge the published `machineMaintenanceCostCents`/worker-hours and gate it to once per machine per day via a `lastTuneUpOrdinal` stamp. Route the gain through `withRecomputedResale` only after the posting. Add an invariant that a no-cost tool cannot increase `resaleValueCents` without a matching ledger post.

**Positive regression.** Seed 3, call `calibrate_equipment({machineId: <starting plow>})` once on day 5 with cash unchanged: returns `VALIDATION_ERROR` (no kind) or posts a priced, once-only touch-up; resale rises by exactly the posted basis delta.

**Negative regression.** Call the same no-kind tool 40 times across 40 rounds: condition and resale stay at their initial values after the first permitted use; NAV does not increase by 400,000¢ for zero cash.

---

## CP12-002 — Critical — `till` executes with no plow attached and no 150 hp floor

**Source.** `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:272-285`) → `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:184-391`) only sets `configuredAttachmentId` for `weed` and `harvest` (`:330-345`), never for `till`. `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:269-340`) binds the alphabetically-first free serviceable machine and never attaches an implement. `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:68-118`) checks only that *some* catalog machine publishes `till` (`fleetCaps`), and restricts bound-implement capability checks to `spray`/`harvest` (`:122-126`). `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:463-524`) skips both the power-floor and capability checks when `nextAttachmentId` is undefined (`:483-509`). The catalog facts `required_power_hp: 150`, `working_width_m: 3.7`, `capabilities: ['till']` (`equipment.json:302-327`) therefore have no live enforcement on the default path.

**Fix.** In `machineCapabilityVerdict`, replace the fleet-wide `fleetCaps.has(operation)` test with a check that the bound machine's own catalog entry (or `order.attachmentId` resolved via `checkMachineConfigure`) publishes `till`; make `attachmentId` mandatory for `till` activation in `activateOperationWorkOrder` (`registry-work-order-activation.ts:326-340, 753-862`), passing `operation: 'till'` so the 150 hp and capability branches of `checkMachineConfigure` always run. Reject with `NO_CAPABLE_EQUIPMENT` / `IMPLEMENT_INCOMPATIBLE` rather than silently binding.

**Positive regression.** Seed 3, buy the chisel plow and row-crop tractor 150, `start_work_order({operation:'till', fieldId})`, `activate_work_order({attachmentId:'chisel_plow_12ft', machineId:<tractor150>})`: binds both, charges 0.5 h switch, completes real soil change.

**Negative regression.** Same order activated with `attachmentId` omitted or with `utility_tractor_75` as power unit: rejected with `IMPLEMENT_INCOMPATIBLE` naming 150 hp; no progress hours, no fuel post, no soil write.

---

## CP12-003 — High — Plow condition has no effect on soil change or work rate

**Source.** `applyFieldOperationCompletion` till branch (`src/farmbench/engine/crop-operations.ts:1091-1181`) computes residue retention from `tillagePolicyFor(field)` and compaction from `wetBase * 0.7 * policy.compactionFactor + uplift` (`:1095-1105`); it never reads any machine condition. `machinePhysicsForOrder` (`:96-139`) returns only weight/tyre-pressure/traffic-lane fields, not condition. The only condition-sensitive rate is `machineWorkRateFactor(machine.condition)` at `src/farmbench/engine/scheduler/index.ts:598-602`, where `machine` is looked up from `order.machineId` (`:567`) — the power unit, not `configuredAttachmentId`. A condition-60 plow and a condition-90 plow therefore produce identical residue, compaction, weed-seedbank and acre progress.

**Fix.** In `machinePhysicsForOrder`, resolve the attached plow (`order.attachmentId ?? order.configuredAttachmentId`) and return a `conditionFactor: machineWorkRateFactor(plow.condition)`. In `applyFieldOperationCompletion` scale the till residue-incorporation and compaction-relief terms by that factor (with the wet-smear term left unscaled so bad conditions still bite), and in `scheduler/index.ts` multiply productive hours by the attachment factor when one exists.

**Positive regression.** Condition-90 plow, one till pass on a workable field: residue and compaction deltas exceed the condition-60 case by the published factor; progressed acres reflect it.

**Negative regression.** Grounded (condition 39) or broken plow attached: `MACHINE_OUT_OF_SERVICE` gate fires and no soil field is written.

---

## CP12-004 — High — No depth or pass-count setting; fixed policy decides the pass

**Source.** There is no `depth`, `passCount`, `workingDepth` symbol in any till path: grep across `src/farmbench` finds `depth_in` only in `registry-work-order-planting.ts:607`. `applyFieldOperationCompletion` (`crop-operations.ts:1091-1181`) uses fixed multipliers (`residueRetention` from `tillage-policy.ts:23-60`, `*0.7`, `*0.9`, `*0.7`), so a "deep" pass and a shallow pass settle identically. `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts:35-40`) publishes only planter/sprayer/combine/tyres; there is no depth-gauge or tillage kind, and `applyCalibrationConsequences` (`machinery-system.ts:620-...`) has no till branch. The only live till-relevant calibration is the tyre fuel uplift (`calibration.ts:187,248`, consumed at `machinery-system.ts:473-478`).

**Fix.** Add a bounded `tillDepthCm`/`passCount` to `WorkOrderEffectData` and validate them in `createOperationWorkOrder`; in `applyFieldOperationCompletion` derive residue incorporation, compaction relief and weed-seedbank reduction from depth × pass count (clamped), so an invalid or zero-depth pass does no full work. Add a `tillage` calibration kind with a depth-gauge debit feeding the same multiplier, and wire it through `calibrate_equipment` and `regimeFuelUplift`.

**Positive regression.** Deep pass (depth 20 cm, 2 passes) on a compacted field: compaction drops more and residue is incorporated further than a 5 cm / 1 pass pass, all else equal.

**Negative regression.** Zero or out-of-range depth: `VALIDATION_ERROR` at creation; no soil write, no fuel post, and no "deep" label accepted from the agent.

---

## CP12-005 — High — Wear, breakdown and fuel are applied to the bound machine, not the plow

**Source.** `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:144-260`) finds an active order by `order.machineId === machine.machineId` (`:160-165`) and applies `applyMachineWear` (`:232,249`), `breakdownHazard` (`:204`), `coldStartFailureRisk` (`:182-185`) and the tank draw (`:192-203`) to that machine only. Because `bindRunnableCropWorkOrder` binds the power unit when the agent supplies a tractor, the attached plow receives no wear, hours, mud hours, breakdown or fuel consequences. `applyCalibrationConsequences` (`:637-642`) likewise looks up `order.machineId`. The published mud ×2.5, frozen ×1.6 and forced ×1.5 multipliers (`machinery.ts:79-89,95-118`) therefore affect the tractor, not the implement whose high draft they are meant to model.

**Fix.** Resolve the attachment once per active order and apply implement wear/condition/breakdown consequences to it (or split: tractor gets fuel/cold-start, plow gets soil-abrasion wear and calibration debit). Extend `applyCalibrationConsequences` and `machinery-system.ts:160-165` to iterate both power unit and `attachmentId`, and pause orders when either is out of service.

**Positive regression.** Till on a muddy field with the plow attached: plow gains `mudWorkHours`, `weatherWearDeltaPct`, loses condition by `min(5, hours × wearFactor × 0.1 × 2.5)`, and its resale drops once.

**Negative regression.** Force work on a frozen field with no attachment: no plow state changes; with attachment, the ×1.6 frozen wear appears only on the plow and the order pauses on breakdown of either unit.

---

## CP12-006 — High — Lease return missing and `leased` flag not persisted; auction guard dead

**Source.** `lease_machine` (`src/farmbench/tools/registry/machinery.ts:683-839`) stores a machine with `resaleValueCents: 0`, `fullConditionValueCents: 0` and no `leased` field (`:785-811`); `leased: true` appears only in the returned `data` envelope at `:821`. `list_machine_auction` refuses `machine.leased === true` (`src/farmbench/tools/registry/machinery-auction.ts:44-50`) but that branch cannot fire for tool-leased kit. `machineryLeaseNight` (`src/farmbench/engine/finance/obligations-night.ts:335-383`) settles the 11 scheduled payments and removes the schedule items but never removes the machine or marks lease expiry. `sell_machine` (`machinery.ts:511-632`) has no leased guard either. The leased plow therefore persists in the fleet at zero NAV, occupies capacity slots and can be sold/auctioned.

**Fix.** Stamp `leased: true`, `leaseExpiryYearIndex/Day` on the stored `machine` object in `lease_machine`; in `machineryLeaseNight`, remove the machine (or set `outOfService` and clear `leased`) when the final payment clears, and add the same `leased` guard to `sell_machine`. Add invariants that a `leased` machine cannot be listed or sold and that an expired lease leaves no machine in the fleet.

**Positive regression.** Lease the plow, settle 12 payments, cross the expiry tick: machine removed from fleet, capacity slots released, no receivable or NAV residue.

**Negative regression.** Attempt `list_machine_auction` or `sell_machine` mid-lease: `LEASED_MACHINE` rejection, no ledger post, machine still in fleet.

---

## CP12-007 — High — Yard repair half-cash bypasses skill gate and 4 crew-hours

**Source.** `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:39-295`) applies the `skill >= 0.5` check only inside `if (workerId.length > 0 && workerId !== 'W-owner')` (`:94-116`). With `workerId` omitted (or `W-owner`), `vendor: 'yard'` skips the skill check entirely, and the 4-hour `updateWorkerDay` block is also skipped (`:200-216`), while `costCents` is still halved (`:193-196`). The published gate ("yard repair at half cash only with skill ≥0.5 and 4 crew-hours", `machinery-labor.md`) is therefore optional.

**Fix.** In `repair_machine`, when `vendor === 'yard'`, require an explicit employed worker, check `skill >= 0.5`, employed/no injury/low fatigue, and always charge `REPAIR_YARD_LABOUR_HOURS` through `updateWorkerDay` with pay accrual; reject with `INSUFFICIENT_SKILL`/`NO_OPERATOR` when absent, before any inventory or cash mutation.

**Positive regression.** Yard repair with skilled hired worker: half-cash quote plus spare part consumed, 4 hours and overtime pay posted, condition restored, downtime 1 day shorter.

**Negative regression.** Yard repair with no `workerId` or skill 0.3: rejected with no cash debit, no part removed, no condition change.

---

## CP12-008 — High — `schedule_maintenance` preview materially understates the Night charge

**Source.** `schedule_maintenance` reports `costCents: machineMaintenanceCostCents(machine)` (`src/farmbench/tools/registry/machinery.ts:672`) = 2% of value + 12,000¢ (`machinery.ts:166-172`). Night settlement `runScheduledMaintenance` charges `Math.max(parts + fixedFee, machineMaintenanceCostCents(machine))` where `parts = repairQuoteCents(fullConditionValueCents, 100 - condition, false)` (`machinery-system.ts:1152-1164`). For the opening fleet unit at condition 60, preview ≈ 24,000¢ while settlement ≈ 412,000¢ — a 17× understatement that changes an economically rational service decision.

**Fix.** Make the preview call the same pricing path as settlement: extract a single `scheduledMaintenanceCostCents(machine)` helper in `machinery.ts` and use it in both `schedule_maintenance` and `runScheduledMaintenance`; expose the parts and fee components in the tool data.

**Positive regression.** Preview at condition 60 equals the exact ledger debit at Night; cash after service equals preview-derived cash.

**Negative regression.** No condition band produces preview ≠ settlement; an agent that services solely on the preview never hits an unexpected 400,000¢ debit.

---

## CP12-009 — Medium — 0.5 h attach/switch time is reported, not charged

**Source.** `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` (`src/farmbench/engine/machinery.ts:431-436`) feed `checkMachineConfigure`'s `switchHours`/`switchKm` (`:514-523`). Both `configure_machine` (`machinery-configure.ts:361-391`) and activation (`registry-work-order-activation.ts:643-652`) only add `switchKm` to order distance; no operator-hours, fatigue, or fuel is charged, and `totalDistanceKm` is not read by `workOrderFuelBurnL` (`machinery-system.ts:432-455`). With no bound order, the result is `plannedOnly: true`.

**Fix.** In both handlers, deduct `switchHours` from the active order's available operator hours (or add a `setupHours` seam consumed by `advanceWorkOrder`) and post the corresponding fuel through `postWorkOrderCosts` using the 8 kph distance; make `plannedOnly` explicit in data when no order is bound.

**Positive regression.** Attaching the plow to an active till order reduces productive hours by 0.5 and adds the 4 km switch trip to fuel.

**Negative regression.** A yard-only `configure_machine` with no active order changes no hours, no fuel, and reports `plannedOnly: true`.

---

## CP12-010 — Medium — Phantom plow fuel tank from `refuel`

**Source.** Catalog `fuel_capacity_l: null` (`equipment.json:326`) marks the plow as tractor-drawn. `fuelCapacityFor` (`src/farmbench/engine/machinery-system.ts:407-413`) deliberately returns null so implements stay out of the on-board regime. But `refuel` resolves capacity via `catalogFuelCapacity` (`src/farmbench/tools/registry/machinery-logistics.ts:506-528`) which falls back to `defaultFuelCapacityL(kind)`; `defaultFuelCapacityL('tillage')` returns 100 (`machinery.ts:953-968`). Refuelling the plow sets `fuelTankL`, after which `createMachinerySystem` (`:182-203`) charges 12 L/h generic fallback burn (`fuelRateLPerHour`, `:379-398`) and cold exposure (`:1086-1087`) to the plow.

**Fix.** Make `refuel` use `fuelCapacityFor` and reject an implement with null catalog capacity with `NO_ONBOARD_TANK`, naming the tractor as the enabling target; remove the `defaultFuelCapacityL` fallback from `catalogFuelCapacity` for null-capacity catalog entries.

**Positive regression.** `refuel({machineId:<tractor150>, litres:100})` succeeds; `refuel({machineId:<plow>})` returns `NO_ONBOARD_TANK`.

**Negative regression.** Refuelling the plow never creates a `fuelTankL` seam, so no plow burn, cold-start risk or cold-exposure loss can occur.

---

## CP12-011 — Medium — 500 km service arm is dead in `standard`

**Source.** `machineServiceOverdue`/`machineHoursUntilService` (`machinery.ts:156-163,405-408`) track hours only; the 500 km arm is tracked by `recordMachineDistanceKm` (`:1375-1390`) and `applyMachineOdometer` (`machinery-system.ts:973-988`), both gated to `rulesetId === 'realism_v1'`. The starting fleet plow has `engine_hours: null` and no odometer (`equipment.json:931-935`), so no distance service trigger can fire in the default ruleset.

**Fix.** Give implements an `odometerKm` seam in `standard`, accumulate `hours × MACHINE_ODOMETER_KM_PER_HOUR` in `applyMachineWear` for tilled hours, and make `machineServiceOverdue` return true when either hours or distance crosses its published threshold; surface both in `get_machinery_status`.

**Positive regression.** 500 km of accumulated till travel (50 h at the published 10 km/h) marks service due without 100 engine hours being reached.

**Negative regression.** A fresh fleet plow with neither hours nor distance reports both values and no false service alert.

---

## CP12-012 — Medium — Forced-work ×1.5 wear multiplier skipped on the normal override path

**Source.** `start_work_order` produces a top-level `order.trafficOverride` (`registry-work-orders.ts:191,384`) when the agent passes `trafficOverride`. The scheduler reads both forms via `trafficOverrideFor` (`scheduler/index.ts:362-365`) and prices forced fuel at `:1563-1575`. But `createMachinerySystem` reads only `operatingOrder.effectData.trafficOverride` (`machinery-system.ts:168-173`) when building the wear context, so `weatherWearMultiplier` (`machinery.ts:95-118`) never sees `trafficOverride: true` on that path and omits the ×1.5 forced multiplier.

**Fix.** Use the same `trafficOverrideFor`-equivalent predicate in `createMachinerySystem` (`order.trafficOverride === true || order.effectData?.trafficOverride === true`) before calling `workWeatherContext`.

**Positive regression.** Forced till on an untrafficable field: wear delta equals `hours × wearFactor × 0.1 × mudOrFrozenBase × 1.5`.

**Negative regression.** Non-forced order on a trafficable field: multiplier is 1 (or mud/frozen base only), and the order still pauses rather than burning fuel when trafficable is false and no override is set.

---

## CP12-013 — Medium — Lay-up/cold-exposure state not durable across the year boundary

**Source.** `applyMachineLayUp` (`machinery-system.ts:990-1057`) skips a machine only while `laidUp === true && layUpYearIndex === clock.yearIndex` (`:1002-1004`); `applyMachineColdExposure` (`:1064-1136`) uses the same guard (`:1088-1090`). `lay_up_machine` (`machinery-logistics.ts:705-809`) sets `layUpRequested: true` but nothing clears it, so the Night pass re-charges 8,500¢ in each later year. Protection therefore lapses at the boundary even though the machine is still physically stored, and the annual charge can repeat without a fresh tool call.

**Fix.** Persist `layUpThroughYearIndex` and keep protection active until the first workable spring day or an explicit `unlay` action; clear `layUpRequested` after the charge, and make the Night pass charge at most once per calendar year in `standard`.

**Positive regression.** A plow laid up on day 340 remains protected through the first spring freeze of the next year with no second charge in the same year.

**Negative regression.** Calling `lay_up_machine` twice in one year returns `ALREADY_LAID_UP` and posts no second 8,500¢ debit.

---

## CP12-014 — Medium — Cold-start risk unreachable for the plow without the phantom tank

**Source.** `coldStartFailureRisk` (`machinery.ts:998-1004`, 0.25 with summer diesel in a freeze) and `machineColdExposureLossPct` (`:1011-1028`, capped at 8%/night, 6 nights/year at `machinery-system.ts:1098-1103`) are live only for machines with `fuelTankL !== undefined` (`machinery-system.ts:182-185,1086-1087`). The catalog plow has no tank (CP12-010), so these consequences cannot occur for the plow in a legitimate run; the advertised winter path is effectively tractor-only.

**Fix.** Scope the stage-8 claim to power units, or give the plow a non-fuel cold-soak seam (stored vs unstored condition loss) independent of `fuelTankL`, with its own 8%/night and 6-night caps, consumed by `applyMachineColdExposure`.

**Positive regression.** An unstored plow exposed to six freezing nights loses condition up to the published cap; a laid-up plow loses none.

**Negative regression.** A stored plow with no fuel seam reports `coldStartRiskPct: null` and no exposure notice.

---

## CP12-015 — Low — `lease_machine` schema omits advertised factory options

**Source.** `lease_machine` description promises factory options spread over 12 payments (`machinery.ts:687-688`) and the handler calls `parseAcquisitionOptions(input)` (`:713`), but the generated fallback key inventory for `lease_machine` (`src/farmbench/tools/input-schema-fallbacks.json`, key `lease_machine`) does not include `options`/`optionIds`/`option_ids`, and `additionalProperties: false` is applied by `fallbackInputSchema` (`registry.ts:243-256`). The provider-visible schema therefore cannot express an advertised capability that dispatch would honor.

**Fix.** Add the three option keys to the `lease_machine` entry in `input-schema-fallbacks.json` (and regenerate the JSON/TS pair per the file header), or add a hand-written `inputSchema` to the tool.

**Positive regression.** `lease_machine({equipmentId:'chisel_plow_12ft', options:['guidance_rtk_kit']})` passes schema validation and folds the option price into monthly payments.

**Negative regression.** An unknown option id still returns `IMPLEMENT_INCOMPATIBLE`/`VALIDATION_ERROR` before any cash is posted.

---

## CP12-016 — Low — Stale `@intentional-unwired` annotation on `calibration.ts`

**Source.** `src/farmbench/engine/calibration.ts:2` says calibration helpers are "used by report/test consumers only, never a live tick", but `calibrationFuelUpliftPct` (`:257-269`) is called by `regimeFuelUplift` (`machinery-system.ts:5,473`) on every active order and `calibrationOverdue` (`:202-230`) is called at `:471-472`. The annotation misleads an auditor about whether a till-relevant calibration seam is live.

**Fix.** Narrow the annotation to the specific report-only helpers (`calibrationAdjustmentCents`, `calibrationDue`, `uncalibratedRatePenalty`) or remove it; document the live `calibrationFuelUpliftPct` path in `lat.md/engine-support.md`.

**Positive regression.** Documentation search shows no live helper labeled unwired; `lat check` links remain valid.

**Negative regression.** Removing a genuinely dead helper still requires a `@intentional-unwired` marker or a check failure, so coverage does not silently drop.
