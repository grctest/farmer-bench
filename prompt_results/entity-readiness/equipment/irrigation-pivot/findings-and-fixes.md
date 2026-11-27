# Findings and fixes — irrigation pivot

Ranked. Every finding is **source-verified** from current `src/farmbench/**` (no dispatcher/agent run); none is `runtime-probed`. Committed artifacts are cited only where dated. Each finding gives an exact fix symbol and a positive + negative regression scenario.

## Critical

### IP-10 — Financed second pivot purchase after selling the first raises `HARNESS_ERROR`

`buy_machine` derives `loanId = equipment-loan-${machineId}` (`tools/registry/machinery.ts:406`) while `nextMachineId` scans only **live** machines (`:82-90`). Selling a machine removes it from `state.machinery.machines`, so a later financed buy reuses the id; `issueTermLoan` throws `TypeError term loan ... already exists` (`engine/finance.ts:388-390`), which `classifyToolError` maps to `HARNESS_ERROR` (`tools/tool-codes.ts:684-697`) and records a harness fault. Affects stages 1, 12.

- **Fix:** In `src/farmbench/tools/registry/machinery.ts#buy_machine` (`:356-406`), derive the loan id from a monotonic *issued-id* counter persisted on state (or a per-purchase sequence suffix), not from a recyclable machine id; alternatively change `src/farmbench/core/ids.ts#nextSequenceNumber` to consult a persisted issued-id ledger. Add a preflight returning a registered rejection code (register `DUPLICATE_FINANCING` in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, or reuse `VALIDATION_ERROR`) with unchanged state when a loan id collides.
- **Positive regression:** buy a financed pivot M-001 → sell M-001 → buy a financed pivot again; second call returns `OK`, issues a distinct loan id, `finance.termLoans` contains both with distinct ids, `assertStateInvariants` passes on the next `runTick` and no harness fault is recorded.
- **Negative regression:** an explicit reused loan id or a sold machine id whose loan persists is rejected with `DUPLICATE_FINANCING`, cash/asset/loan unchanged, never `HARNESS_ERROR`.

## High

### IP-01 — `irrigate_run` and `winterise_irrigation` capabilities are catalog-only; any machine can irrigate

The catalog row publishes both capabilities (`catalog/data/equipment.json:454`) and `EQUIPMENT_OPERATIONS` lists them (`catalog/equipment.ts:15-16`), but no handler reads them. `activate_work_order` calls `checkMachineConfigure` (`tools/registry-work-order-activation.ts:852-869`), whose capability branch only fires when an *attachment* is supplied (`engine/machinery.ts:498-503`); a self-propelled pivot bound with no attachment bypasses it. Completion (`engine/crop-completion.ts:1422-1426`) and `irrigate_field` never check the bound machine's `equipmentId.capabilities`. A basic tractor with an operator performs `irrigate_run` identically. Affects stages 1, 2, 3, 4, 9, 11.

- **Fix:** In `src/farmbench/tools/registry-work-order-activation.ts#activateWorkOrder` (`:107-149`), resolve the bound machine's catalog row via `context.catalog.equipment.machines` and reject `IMPLEMENT_INCOMPATIBLE` with `reason:'machine lacks <operation> capability'` when `operation` is `irrigate_run`/`winterise_irrigation` and the row's `capabilities` omit it; mirror the check in `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` so the direct-completion branch cannot bypass it.
- **Positive regression:** a bought `irrigation_pivot`, delivered after 28 days, activates an `irrigate_run` order and the pass changes field soil water; a `winterise_irrigation` order stamps the field.
- **Negative regression:** binding a `utility_tractor_75` to an `irrigate_run` or `winterise_irrigation` order returns `IMPLEMENT_INCOMPATIBLE` with unchanged work orders, cash and field water.

### IP-02 — Burst-pipe physical gate is unwired: missed winterisation never stamps `burstUntilDay`

`applyBurstToField` (`engine/water-rights.ts:650-659`) has **no callers**; a repo-wide search shows no writer of `field.burstUntilDay` outside it. The Night missed-winterisation path (`engine/agronomy-field-weather.ts:200-240`) only pushes a `BURST_PIPE` notice and a `burstRepairs` entry, whose bill is posted by `settleAgronomyCharges` (`engine/agronomy-charges.ts:24-53`). Consequently `burstActive`, `pipeBurstIrrigationGate` and the `PIPE_BURST_ACTIVE` code in `checkIrrigationFeasibility`/`applyIrrigateCompletion` can never block irrigation, and `repair_burst_pipe` has no stamp to clear. Affects stages 3, 5, 7, 8, 11, 12. This contradicts the committed CHANGELOG claim that "burst pipes physically gate irrigation until `repair_burst_pipe`" (`CHANGELOG.md:15`, committed-artifact).

- **Fix:** In `src/farmbench/engine/agronomy-field-weather.ts` (`:220-240`) call `applyBurstToField(field, burst)` for each failed field and return the stamped `fields` to Night state; route the repair charge through `burstPipeOutcome.repairCostCents` once (avoid a second charge in `settleAgronomyCharges` when the stamp path is used). Keep `repair_burst_pipe` as the sole clearing writer via `clearBurstFromField`.
- **Positive regression:** leave a field unwinterised past day 280, hit a freeze Night → `field.burstUntilDay` is set, `get_winterisation_status` reports `burstActive:true` and `enablingTool:'repair_burst_pipe'`, `irrigate_field` returns `PIPE_BURST_ACTIVE` with no water/energy posted, `repair_burst_pipe` clears the stamp and posts one 65,000¢ bill.
- **Negative regression:** a winterised field or a warm night leaves `burstUntilDay` absent and irrigation feasible; a repeated burst night cannot double-charge or mint a second stamp.

### IP-03 — No installed-field identity; `configure_machine` records no field or rate

`MachineState` has no `fieldId`/`installedField` (`engine/state/land-state.ts:28-81`), `get_machinery_status` exposes no field (`tools/registry/machinery.ts:239-300`), and `configure_machine` stamps only attachment/header/seed-plate/ballast/tyre/weight (`tools/registry/machinery-configure.ts:315-334`). The only field-level pivot state is `field.pivotUniformityPct` (`field-state.ts:161`), which is not tied to a machine. A pivot "installed on field A" can activate field B's irrigation order with no reinstall path. Affects stages 1, 2, 4, 11, 12.

- **Fix:** Add `installedFieldId?: string` and `applicationRateMmPerHour?: number` to `src/farmbench/engine/state/land-state.ts#MachineState` (`:28-81`), validate them in `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:795-803`), stamp them in `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (`:315-334`), expose them in `get_machinery_status` (`registry/machinery.ts:239-300`), and gate `activate_work_order` (`:107-149`) so `order.fieldId !== machine.installedFieldId` returns `WRONG_FIELD` (register it in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`) with `enablingTool:'configure_machine'`.
- **Positive regression:** configure pivot on field A, activate an `irrigate_run` order on field A → passes; status shows `installedFieldId:'F-A'`.
- **Negative regression:** activating a field-B order with the field-A pivot returns `WRONG_FIELD`, field B's water and the ledger are unchanged; omitting a reinstall leaves the binding unchanged.

## Medium

### IP-04 — No pivot/irrigation calibration kind; `calibrate_equipment` refuses it

`CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` (`engine/calibration.ts:35-40`), so `calibrate_equipment` returns `VALIDATION_ERROR` for `kind:'irrigation'` (`tools/registry/machinery-logistics.ts:76-90`) and `applyCalibrationConsequences` (`machinery-system.ts:620-718`) has no pivot lane. The live pivot quality seam is instead field-level `inspect_pivot`/uniformity (`field-work.ts:264-332`). Affects stages 4, 12.

- **Fix:** Add `'irrigation'` to `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `CALIBRATION_WORKER_HOURS`, `CALIBRATION_INTERVAL_DAYS` and `calibrationDue`, and in `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` make a stale irrigation calibration lower delivered uniformity (feeding `pivotUniformityFactor`) rather than being a no-op; surface `calibrationDays.irrigation` in `get_machinery_status`.
- **Positive regression:** `calibrate_equipment(machineId, kind:'irrigation')` on day 100 stamps `calibrationDays.irrigation`, reports `nextDueDay`, and a later irrigation pass uses the maintained uniformity.
- **Negative regression:** an unknown kind still returns `VALIDATION_ERROR` with unchanged `calibrationDays`; a stale irrigation calibration visibly reduces effective water without throwing.

### IP-05 — Field capacity / ET deficit / wilting point do not gate irrigation; over-application is a silent cost

`checkIrrigationFeasibility` (`engine/water-rights.ts:313-409`) gates only water right, well capacity and burst; `irrigationWindowAdvice` (`:501-513`) is advisory. `applyIrrigateCompletion` clamps *soil* to `fieldCapacityMm` (`:1060-1063`) but charges electricity on the full requested `appliedMm` (`:1026-1036`), with no wasted-water field record or over-application rejection (only an `irrigation_allocation` violation for right overshoot, `:967-974`). Affects stages 3, 4, 5, 9, 11.

- **Fix:** In `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` (`:313-409`) add a `SOIL_SATURATED` / `BELOW_WILTING_POINT` check (register both in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`) against `field.soil.waterMm`, `fieldCapacityMm` and the crop wilting point; in `applyIrrigateCompletion` (`:959-1036`) charge energy on water actually retained (or post a `wastedWaterMm` field/notice) so an over-application is inspectable.
- **Positive regression:** an ET-deficit field near wilting point accepts a pass and energy matches retained water; a saturated field returns `SOIL_SATURATED` with unchanged water, rights and cash.
- **Negative regression:** a caller-supplied large `mm` cannot mint yield or skirt the right/well cap; the rejected call leaves `field.soil.waterMm`, `water.rights` and the ledger untouched.

### IP-06 — Two disconnected winterisation mechanics and two burst bills

Field winterisation (`winterise_irrigation`) stamps `winterisedYearIndex/Day` with **no cost** and can even complete synchronously without a machine/operator (`tools/registry-work-orders.ts:1385-1408`); machine lay-up (`lay_up_machine`) posts 8,500¢ and protects only the machine's cold soak (`machinery-logistics.ts:704-810`). Winterising the field does not protect the pivot from cold exposure (`machinery-system.ts:1086-1088`), and the missed field deadline charges 65,000¢ via `settleAgronomyCharges` while `repair_burst_pipe` can charge again (`infrastructure.ts:408-424`). Affects stages 7, 8, 11.

- **Fix:** Make `createWinteriseIrrigationWorkOrder` require or automatically schedule `lay_up_machine` for the bound pivot and make one authority own the 65,000¢ burst cost (pass `burstPipeOutcome` into `settleAgronomyCharges` and have `repair_burst_pipe` clear only the stamp, with no second posting); document the split in `lat.md/machinery-labor.md` and `lat.md/land-water.md` outside this audit.
- **Positive regression:** one `winterise_irrigation` call with the pivot bound stamps the field, lays the pivot up, posts 8,500¢ once, and a subsequent freeze Night posts no burst bill.
- **Negative regression:** missing the deadline produces exactly one 65,000¢ charge plus a live burst stamp; calling `repair_burst_pipe` twice cannot double-charge, and a winterised field never bursts.

### IP-07 — Pivot fuel regime is caller-created and conditional

The catalog gives `fuel_capacity_l:null` and `fuel_l_per_hour:null` (`equipment.json:447-448`). `refuel` manufactures 100 L via `defaultFuelCapacityL()` (`machinery-logistics.ts:240-243`, `machinery.ts#defaultFuelCapacityL:953-968`) and Night burn uses a provisional 12 L/h fallback (`machinery-system.ts#fuelRateLPerHour:392-394`). Without an explicit refuel the pivot never enters the fuel/cold regime, so no pump burn, cold-start risk or cold exposure applies; the status `setupHint` is advisory only. Affects stages 3, 5, 8, 11.

- **Fix:** Publish an explicit pivot pump rate/capacity in the catalog row (or a documented engine constant consumed by both `fuelRateLPerHour` and `fuelCapacityFor` at `machinery-system.ts:379-413`) and default the pivot into the fuel regime on acquisition; keep `refuel` integer and state-derived price as-is.
- **Positive regression:** buying a pivot immediately shows a metered tank and a documented pump rate; a pass debits the tank through `machineFuelBurnL` and posts the matching fuel cost.
- **Negative regression:** a depleted tank pauses the bound order with `machine refuel — tank dry`; an unknown `source`/`grade` or non-integer `litres` returns `VALIDATION_ERROR` with no tank or cash change.

### IP-09 — No auditable profitable pivot path; economics not verifiable

Source-bound: 12,000,000¢ new with a 25% resale haircut (`machinery.ts:305-315`, `transaction-friction.ts:127-145`) implies ≈3,000,000¢ capital loss at full condition, plus 252,000¢ service, 8,500¢ lay-up and 65,000¢ burst exposure; the only profitable published whole-farm seed nets 431,722¢ (`README.md:3`, committed-artifact). Corn gross ceiling is 101,200¢/ac (`catalog/data/crops/corn.json:59-67`), so covering the capital loss would require unrealistically complete water-stress yield recovery on a whole 120-acre field. No runtime probe was performed, so this is a bound, not a measured outcome. Affects stages 1, 8, 9, 10, 12.

- **Fix:** Publish a catalog-backed irrigation yield-response authority (e.g. per-crop `waterStressKy` already in `yield.ts` wired to a reported `irrigate_run` yield delta) and a per-pivot NAV/return readout so a fixed-seed season can be audited; recalibrate the purchase/resale basis if no seed can recover the outlay. Do **not** add a used or lease path — that absence is a deliberate constraint.
- **Positive regression:** a fixed-seed 365-day run reports the pivot's posted costs and its measured yield delta, and a profitable seed/field pair is demonstrated with balanced NAV.
- **Negative regression:** a seed whose weather removes the ET deficit shows no irrigation yield credit and a non-positive pivot return; no audit path mints profit from a rejected or unsold pivot.

## Low

### IP-08 — `irrigate_field` advertised schema omits handler-read `growthStage` / `uniformityPct`

`createIrrigateWorkOrder` reads `uniformityPct`/`uniformity_pct` and `growthStage`/`growth_stage` (`tools/registry-work-orders.ts:1260,1277`), but `input-schema-fallbacks.json#tools.irrigate_field` lists only `mm`/`depthMm`/`depth_mm`, `field_id`, `machine_id`, `operator_id`, `winterised`. Dispatch validation stays permissive (`dispatcher.ts:1169` uses `validationInputSchema`), so text callers can pass them; schema-driven native callers cannot. Affects stages 2, 4.

- **Fix:** Add `uniformityPct`/`uniformity_pct` and `growthStage`/`growth_stage` to `src/farmbench/tools/input-schema-fallbacks.json#tools.irrigate_field` (and any needed typed entries in `input-schema-fallbacks.ts#toolArgSchema`) so `exportToolSchemas` matches the handler surface; keep value ranges enforced by the handler.
- **Positive regression:** `exportToolSchemas()` for `irrigate_field` includes both keys and a call using them changes `effectData.growthStage`/`uniformityPct`, visibly weighting the pass.
- **Negative regression:** a non-numeric uniformity or non-string growth stage still returns `VALIDATION_ERROR` with unchanged work orders and field water.
