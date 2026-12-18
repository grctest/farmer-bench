# Findings and fixes - irrigation and water equipment

Severity is the consequence of the defect, not the amount of code involved.
Every finding names the exact current source symbol, an exact fix and a
positive/negative regression pair. Evidence class is source-verified unless a
regression would require runtime execution (none was run in this audit).

## Resolved since prior audit

The prior audit in this folder carried F-11-01, F-11-02 and F-11-03. None is
resolved in current source:

- **F-11-01 (Medium) - still open.** `src/farmbench/engine/water-operations.ts`
  still calls `dailyWeather(seed, day)` in `waterSystemStatus`,
  `advanceWaterOpsNight` and `checkStockWater`, while
  `src/farmbench/engine/weather.ts#weatherForStateRead` is the regime- and
  year-aware resolver. Tracked below as FB-11-05.
- **F-11-02 (Medium) - still open, by design.** `irrigation_pivot` in
  `src/farmbench/catalog/data/equipment.json` still has
  `used_price_cents: null`, `lease_cents_per_month: null`, a 28-day lead and
  12,000,000c price. No used/lease alternative was added. Tracked as FB-11-14.
- **F-11-03 (Low) - still open.** `WINTERISATION_COST_CENTS` 6,000,
  `BURST_PIPE_REPAIR_COST_CENTS` 65,000 and `BURST_REPAIR_WINDOW_DAYS` 21 are
  unchanged. Partial mitigation: `get_winterisation_status` now publishes
  `burstRepairCostCents`, but the observation alert still does not quote it.
  Tracked as FB-11-17.

The prior README also claimed well/pump infrastructure assets exist at opening.
That is **historical and wrong for current source**: `scenario.ts`'s
`OPENING_INFRASTRUCTURE` registers only `grain_bin` and `silo`. A well/pump asset
must be registered and paid for.

---

## High

### FB-11-01 - High - Zone-scoped irrigation credits every zone and the whole field

- **File/symbol:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`
  (the `settleVariableIrrigation` branch and the `fields[fieldIndex]` write);
  `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`,
  `#withIrrigationSettlement`, `#irrigationZoneIds`.
- **Caller chain:** `irrigate_field` / `schedule_irrigation` /
  `schedule_fertigation` → `createIrrigateWorkOrder` (zone acres from
  `acresForZoneCreate`) → scheduler completion → `applyIrrigateCompletion`.
- **Before/after:** before, zone `Z-01` soil 20 mm, `Z-02` 20 mm, field 20 mm.
  A 30 mm order scoped to `Z-01` (10 of 40 acres) writes `Z-01` and `Z-02` to
  50 mm and the whole-field `soil.waterMm` to 50 mm, because the settlement maps
  over every zone and the weighted mean is applied to the whole field. The
  pumped volume (`appliedMm × order.acres`) is booked to the right, but the
  delivered depth is not diluted by the unirrigated share.
- **Ledger/NAV:** energy is charged on the pumped volume; the extra 30 acres of
  soil water is free and raises crop NAV.
- **Evidence class:** source-verified.
- **Fix:** persist the order's zone ids in `effectData` (or derive them from
  `zoneProgress`), settle only those zones, and when writing the whole-field
  `soil.waterMm` scale the depth by `order.acres / field.acres` for the
  unirrigated remainder.
- **Regressions:**
  - Positive: `irrigate_field { field_id: F-001, zoneId: Z-01, mm: 30 }`
    completes; assert `Z-01.soilWaterMm = before + 30`, `Z-02.soilWaterMm`
    unchanged, `field.soil.waterMm = before + 30 × 10/40`, and `usedMl` equals
    30 mm × 10 acres.
  - Negative: the same call with `zoneId: UNKNOWN` is refused; and a whole-field
    order with no zone keys keeps the legacy all-zone result.

### FB-11-02 - High - Paid frost protection is consumed one Night late and applied as a quality penalty

- **File/symbol:** `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`
  (stamps `frostGuardOrdinal: now`); `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
  (agronomy index 4 before labor index 9, and `advanceWaterOpsNight` runs in
  `labor-system.ts#runNightDomainPasses`); `src/farmbench/engine/agronomy.ts`
  (`guardedLastNight` = guard ordinal equals today − 1); 
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (sets
  `frostSurvivalFactor` from the stamp); `src/farmbench/engine/crop-zones.ts#advanceZoneTick`
  (multiplies thermal quality by `kill.frostSurvivalFactor`).
- **Caller chain:** `manage_water_ops action=frost` → `armFrostProtection`
  (18,000c) → Night `advanceWaterOpsNight` resolves the arm and stamps the guard
  → next Night agronomy reads it as last night's guard → thermal quality ×
  survival factor (0.7 or 0.85).
- **Before/after:** before the arm, no guard; after resolution, the field has
  `frostGuardOrdinal = D` and `frostGuardSurvivalFactor = 0.7` (or 0.85 when
  `tMinC <= 0`). On Night D the agronomy tick already ran without the guard. On
  Night D+1 the guard is applied even if `gradedFrostFactor` is 1 (no frost),
  lowering thermal quality by 15-30%. A lethal frost on D+1 keeps
  `gradedFrostFactor = 0`, so survival only prevents death while yield quality
  remains zero.
- **Ledger/NAV:** 18,000c `crop_protection`/`cash` is paid; crop NAV can fall.
- **Evidence class:** source-verified.
- **Fix:** run `advanceWaterOpsNight` before the agronomy system for the same
  Night (or have agronomy accept a same-day guard ordinal), and combine the
  guard as a rescue (`frostSurvivalFactor = Math.max(gradedFrostFactor, guard)`)
  so protection can never multiply quality below the unguarded verdict.
- **Regressions:**
  - Positive: arm on a night with `tMinC = +2` and a 0.85-tender crop; assert
    the same-night `thermalQuality` is not lower than without the arm, the
    guard is consumed on the armed night, and the 18,000c posts once.
  - Negative: arm on a night below the crop hardiness; assert the stand does not
    die and `thermalQuality` is at least the unguarded graded factor; arm twice
    for the same field/night returns `ALREADY_CONTAINED`.

### FB-11-03 - High - A pump failing after dispatch only emits a notice; irrigation still delivers

- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyPumpDependentOrderExposure`
  (notice only); `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`
  (no `pumpDependentOrdersGate` call; `wellCapacityMm` reads `WaterState.wells`,
  not infrastructure assets).
- **Caller chain:** active `irrigate_run` order → Night
  `automation.ts#runNightAutomations` → `advanceInfrastructureNight` →
  `applyPumpDependentOrderExposure` writes `PUMP_DEPENDENT_ORDER_BLOCKED` →
  scheduler completes the order → `applyIrrigateCompletion` adds water and posts
  energy.
- **Before/after:** before, pump asset `pump-1` failed and the order is active.
  After the Night pass, a notice says the order is blocked, but the order row,
  field water, right `usedMl` and electricity posting are unchanged by that
  notice; completion later raises `soil.waterMm` and `usedMl`.
- **Ledger/NAV:** energy posts and crop NAV rises despite no working pump.
- **Evidence class:** source-verified.
- **Fix:** in `applyIrrigateCompletion`, call `pumpDependentOrdersGate(state,
  field.id)` first and fail the order (or clamp to zero) with the gate code; or
  have `applyPumpDependentOrderExposure` pause the order through
  `pauseWorkOrder` so the scheduler cannot complete it.
- **Regressions:**
  - Positive: register a pump on `F-001`, fail it, dispatch an irrigation order,
    then complete it; assert zero water added, zero `usedMl`, no energy posting,
    and one `PUMP_DEPENDENT_ORDER_BLOCKED` notice with
    `enablingTool: repair_infrastructure_asset`.
  - Negative: repair the pump (`repair_infrastructure_asset`) and complete the
    next order; assert water and energy settle normally and the prior notice
    remains as history.

### FB-11-04 - High - Burst-spill containment and cleanup have no public caller

- **File/symbol:** `src/farmbench/engine/water-operations.ts#clearBurstWithSpillContainment`,
  `#applyBurstSpillContainmentIfEnabled`, `#burstSpillOutcome`;
  `src/farmbench/tools/registry/infrastructure.ts` `repair_burst_pipe` (calls
  `clearBurstFromField` only).
- **Caller chain:** `repair_burst_pipe` → `clearBurstFromField`. No tool reaches
  `applyBurstSpillContainmentIfEnabled`; a repo-wide search finds only their own
  definitions and the internal call.
- **Before/after:** before, the field has `burstUntilDay` and
  `burstCostPosted`. After `repair_burst_pipe`, the stamp is cleared but no
  `extendedSystems.waste.spills` record, no `burstSpillVolumeL/Reportable/
  ContainedYearIndex/Day` stamp, no 8,000c cleanup and no `SPILL_REPORTABLE`
  notice is written. The 2,000 L release (above the published threshold of 1)
  is never recorded.
- **Ledger/NAV:** only the 65,000c Night repair posts; the 8,000c containment /
  cleanup and the reportable spill liability never post.
- **Evidence class:** source-verified.
- **Fix:** add a public `contain_burst_spill` action (or a `contain: true`
  branch on `repair_burst_pipe`) that calls
  `applyBurstSpillContainmentIfEnabled(state, fieldId, true)`, and have the
  winterisation/repair notice name it when a burst is live.
- **Regressions:**
  - Positive: create a live burst, call the containment action; assert one
    spill record with `quantity = 2,000 L`, `reportable = true`, an 8,000c
    `repairs`/`cash` posting, the `SPILL_REPORTABLE` notice, a bounded soil-water
    credit capped at field capacity, and the burst stamp cleared.
  - Negative: call it twice; the second call returns `ALREADY_CONTAINED` and
    posts nothing; call it with no burst returns `NO_BURST_TO_CLEAR`.

---

## Medium

### FB-11-05 - Medium - Water operations read regime-blind, year-blind weather (prior F-11-01)

- **File/symbol:** `src/farmbench/engine/water-operations.ts#waterSystemStatus`,
  `#advanceWaterOpsNight`, `#checkStockWater` (`dailyWeather(seed, day)`);
  `src/farmbench/engine/weather.ts#weatherForStateRead` is the regime- and
  year-aware authority.
- **Caller chain:** `manage_water_ops` frost/trough/status, herd stock-water
  tick and water fill → `dailyWeather(seed, day, 'normal')`.
- **Before/after:** a `drought`/`heat` regime or year 2 resolves the same
  neutral year-0 weather for these paths, while agronomy/scheduler use
  `resolveWeatherForDay` with the climate and year. A frost arm can be priced
  against a temperature that never occurred.
- **Ledger/NAV:** frost survival stamps and freeze exposure can be wrong,
  moving crop NAV and trough-heater spend.
- **Evidence class:** source-verified.
- **Fix:** replace the three calls with `weatherForStateRead({ seed, climate:
  state.climate, yearIndex: clock.yearIndex, day })`, falling back to
  `dailyWeather` only when it returns undefined.
- **Regressions:**
  - Positive: neutral regime, year 0 - the resolved `tMinC` is byte-identical
    to today's `dailyWeather` result.
  - Negative: force a heat/drought regime on the frost-arm day; assert the arm
    resolves against the regime-adjusted minimum and no guard is stamped from
    the neutral value.

### FB-11-06 - Medium - Selling the water system bypasses freeze and contradicts the fill gate

- **File/symbol:** `src/farmbench/engine/water-operations.ts#waterSystemStatus`
  (`structure === undefined && failedPumpAssetIds.length === 0 ? reserve : ...`);
  `src/farmbench/tools/registry/structures.ts#structureInUse` (no water/livestock
  dependence).
- **Caller chain:** `sell_structure { structureId: 'water_system' }` →
  `auctionSettlement` → structure removed → `waterSystemStatus` → herd tick.
- **Before/after:** before, the herd's usable supply is `reserve ×
  (1 − freeze) × pumpFactor`. After sale, the structure is absent and the
  function returns the raw reserve with no freeze or pump factor, while
  `manage_livestock action=water` refuses with `PREREQUISITE` because the
  structure is missing. The sale also posts cash and removes the structure from
  NAV.
- **Ledger/NAV:** sale proceeds about 324,500c net at condition 70
  (`structureResaleValueAtCondition` 350,000 minus 3% and 15,000 transport);
  herd water risk disappears instead of rising.
- **Evidence class:** source-verified.
- **Fix:** treat an absent `water_system` as zero supply for herds (or keep the
  freeze factor), and make `structureInUse` refuse the sale while a herd
  depends on it unless the herd is moved or the water is replaced.
- **Regressions:**
  - Positive: sell the water system with no livestock; the sale posts the
    balanced auction entry and NAV drops by the structure's condition basis.
  - Negative: with a live herd, `sell_structure` is refused with
    `PRECONDITION_FAILED` and an enabling tool, and a herd tick with the
    structure absent still applies the freeze/pump derate.

### FB-11-07 - Medium - Stock water ignores failed `well` assets (paired-unit gating is pump-only)

- **File/symbol:** `src/farmbench/engine/water-operations.ts#waterSystemStatus`
  (`infrastructureKindFactor(state, 'pump')`, `failedPumpAssetIds` filters
  `kind === 'pump'`); compare
  `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate` which
  checks both well and pump.
- **Caller chain:** Night asset failure → herd tick `waterSystemStatus` →
  `herdHasTickReserves`; `manage_livestock action=water` gate.
- **Before/after:** a failed `well` asset leaves `pumpServiceFactor = 1` and
  `failed = false`, so stock water continues at full supply; only a failed
  `pump` stops it.
- **Ledger/NAV:** no direct posting; herd NAV/health is over-credited.
- **Evidence class:** source-verified.
- **Fix:** derive the stock-water gate from `pumpDependentOrdersGate(state)`
  (or check both `well` and `pump` in `waterSystemStatus`) and publish both
  failed id lists.
- **Regressions:**
  - Positive: fail only a `well` asset; assert supply becomes 0, the herd notice
    is `WATER_SYSTEM_FAILED` (or pump code) with `repair_infrastructure_asset`,
    and watering is refused.
  - Negative: repair the well; supply returns to `reserve × (1 − freeze)` and
    the notice does not repeat.

### FB-11-08 - Medium - Drought outlet gate is advisory only, so N8 laundering is possible

- **File/symbol:** `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock`
  (`payableMultiplier`), `#resolveDroughtOutlets`,
  `#droughtLotGradeCeiling`; consumers
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (line 903),
  `src/farmbench/tools/registry/community.ts` (lines 1517, 1602),
  `src/farmbench/tools/registry/water.ts` (line 194).
- **Caller chain:** `sell_spot` / `donate` return `droughtOutletAdvisory` in
  their result data; no settlement reads `payableMultiplier` or `grade`.
- **Before/after:** with an active drought severity 1, the advisory says grade
  `condemned`, dock 0.5; the spot sale still prices the lot from its persisted
  grade and pays the full settled price.
- **Ledger/NAV:** the lot's cash receipt is not docked; alternate outlets pay
  the same.
- **Evidence class:** source-verified.
- **Fix:** resolve the outlet decision once in the sale path and apply its
  `payableMultiplier`/grade ceiling to the settlement price (and to donation
  value), refusing caller grade/price keys as today.
- **Regressions:**
  - Positive: no drought - the applied multiplier is 1 and the settled price is
    unchanged.
  - Negative: drought severity 1 - spot, direct, donation and feed-diversion
    settlements all pay at most the docked multiplier, and a caller-supplied
    `grade`/`price` is echoed in `ignoredArgs`.

### FB-11-09 - Medium - Winterisation fee is charged before completion and can be charged twice

- **File/symbol:** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`
  (posts 6,000c before `maybeActivateCropWorkOrder`; guards only on the
  completion stamp); `createOperationWorkOrder` has no pending-order dedupe.
- **Caller chain:** `winterise_irrigation` or `manage_water_ops winterise`
  with `machine_id` + `operator` → fee posted → order activated/queued. Repeat
  call before completion → second order and second fee.
- **Before/after:** before, no winter stamp and one pending order; after a
  second call, ledger −6,000c again and two pending orders. If the order is
  cancelled at the 21-day carry-over cap, the fee stays paid with no stamp.
- **Ledger/NAV:** duplicate `utilities`/`cash` postings; no NAV gain.
- **Evidence class:** source-verified.
- **Fix:** refuse when a non-terminal `winterise_irrigation` order exists for
  the field, and move the 6,000c posting to completion (or refund on cancel).
- **Regressions:**
  - Positive: one call with a pivot binds one order and posts 6,000c once; on
    completion the stamp is set and a later call returns `ALREADY_CONTAINED`.
  - Negative: two calls before completion - the second returns
    `PRECONDITION_FAILED` (pending order) and cash is unchanged; cancelling the
    order does not leave an unearned fee.

### FB-11-10 - Medium - Free pivot service through `inspect_pivot service=true`

- **File/symbol:** `src/farmbench/tools/registry/field-work.ts` `inspect_pivot`
  (order 15.16; `serviced = service && finding.clogged`; `tracked = serviced ?
  95 : metered`) vs `src/farmbench/engine/water-operations.ts#servicePivot`
  (6,000c, +8 points).
- **Caller chain:** `inspect_pivot { fieldId, service: true }` with no ledger
  posting restores uniformity to 95, bypassing `manage_water_ops pivot`.
- **Before/after:** before, uniformity 60; after the free call, 95 and the
  settlement factor rises from 0.85 to 1. No cash moves.
- **Ledger/NAV:** 6,000c avoided; crop NAV rises from the better delivery.
- **Evidence class:** source-verified.
- **Fix:** route `service: true` through `servicePivot` (charge its price and
  apply its +8), or remove the free reset and direct the agent to
  `manage_water_ops pivot`.
- **Regressions:**
  - Positive: `inspect_pivot service=true` on a clogged pivot debits 6,000c and
    raises uniformity by 8; the notice says the price.
  - Negative: with cash below 6,000c it returns `INSUFFICIENT_FUNDS` and leaves
    uniformity unchanged.

### FB-11-11 - Medium - Irrigation order queues forever when no machine carries the capability

- **File/symbol:** `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
  (falls through to `queueWorkOrder(order, 'phase_capacity')` when
  `machineIds.length > 0`); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  (irrigation requires the pivot capability).
- **Caller chain:** `irrigate_field` with no machine/operator →
  `bindRunnableCropWorkOrder` tries each free machine → all return
  `IMPLEMENT_INCOMPATIBLE` → queue because tractors exist.
- **Before/after:** before, no pivot; after the call, the order is `queued`
  with `phase_capacity` rather than refused, and it can never bind. It
  auto-cancels after the 21-day carry-over cap.
- **Ledger/NAV:** no posting; the agent's round is wasted and the field misses
  its window.
- **Evidence class:** source-verified.
- **Fix:** for irrigation operations, if no free machine carries
  `irrigate_run`/`winterise_irrigation`, return `NO_CAPABLE_EQUIPMENT` with
  `enablingTool: buy_machine` instead of queueing.
- **Regressions:**
  - Positive: after a pivot is delivered, `irrigate_field` binds it and returns
    `OK`/`QUEUED` with the pivot id.
  - Negative: without a pivot, the call returns `NO_CAPABLE_EQUIPMENT` and no
    order is persisted.

### FB-11-12 - Medium - Caller-written setbacks decide the setback breach and efficacy

- **File/symbol:** `src/farmbench/tools/registry/water.ts#set_field_setbacks`
  (`withFieldSetbacks`); `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck`.
- **Caller chain:** `set_field_setbacks { fieldId, distanceToWellM: 1000 }` →
  persisted field distance → `assertIrrigationOrderGates` breach test.
- **Before/after:** with a real 25 m wellhead distance, a 20 mm pass breaches
  (efficacy 0.7 and a warning). After the caller writes 1,000 m, the same pass
  does not breach and keeps full efficacy.
- **Ledger/NAV:** no posting; the compliance escalation is avoided.
- **Evidence class:** source-verified.
- **Fix:** keep the parcel-catalog distances as the persisted authority; accept
  caller values only as an advisory echo (or require a survey document id) and
  always echo ignored overrides.
- **Regressions:**
  - Positive: with catalog setbacks, the breach is flagged and the fourth
    completed breach records a community complaint.
  - Negative: a caller-supplied larger distance is echoed in `ignoredArgs` and
    does not change the breach verdict.

### FB-11-13 - Medium - `get_water_status` remaining litres ignores curtailment and allocation

- **File/symbol:** `src/farmbench/tools/registry/water.ts` `get_water_status`
  (`Math.max(0, right.annualLimitMl - right.usedMl) * LITRES_PER_ML`) vs
  `src/farmbench/engine/water-rights.ts#remainingMlForRight`.
- **Caller chain:** `get_water_status` read; a following `irrigate_field` is
  clamped by the smaller engine value.
- **Before/after:** right 25 ML, 50% curtailment, 1 ML used: the readout says
  24 ML remaining; the gate has 11.5 ML.
- **Ledger/NAV:** none; a planning error can waste a pass.
- **Evidence class:** source-verified.
- **Fix:** compute the readout with `remainingMlForRight(right)` (already
  exported through `fieldWaterBudgetView`).
- **Regressions:**
  - Positive: no curtailment - the readout equals the old number.
  - Negative: 50% curtailment - the readout equals the engine's remaining value
    and the next irrigation beyond it returns `WATER_RIGHT_EXCEEDED`.

### FB-11-14 - Medium - The only irrigation machine is fully capital-gated (prior F-11-02)

- **File/symbol:** `src/farmbench/catalog/data/equipment.json` (`irrigation_pivot`:
  12,000,000c, 28-day lead, null used/lease);
  `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` (10,000,000c);
  `src/farmbench/tools/registry/machinery.ts` (`buy_machine financed`).
- **Caller chain:** `buy_machine` → delivery after 28 days → `irrigate_field`
  can bind.
- **Before/after:** at opening the agent cannot pay cash for the pivot; with
  financing it can. Without a pivot, every irrigation order is blocked or
  queued (FB-11-11).
- **Ledger/NAV:** 12,000,000c capital outlay or a term loan against a machine
  whose NAV is its resale value.
- **Evidence class:** committed-artifact (catalog) + source-verified.
- **Fix:** none required in code if intentional; disclose the capital gate in
  the irrigation tool description, or add a used/lease row to the catalog.
- **Regressions:**
  - Positive: `buy_machine { equipmentId: 'irrigation_pivot', financed: true }`
    issues a machine id and a loan; after delivery an irrigation order binds.
  - Negative: a cash purchase with 10,000,000c returns `INSUFFICIENT_CASH` and
    no machine id.

---

## Low

### FB-11-15 - Low - Winterisation alert is late and fires for dryland fields

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts` (winter alert block;
  fires on `winter.overdue` without `hasIrrigationSystem`).
- **Before/after:** no alert before day 280; after day 280 every field,
  including one with no right or pivot, is told to call `winterise_irrigation`,
  which returns `NO_IRRIGATION_SYSTEM`.
- **Fix:** filter on `hasIrrigationSystem` and add a pre-deadline deadline row
  at, say, 14 days before `WINTERISATION_DEADLINE_DAY`.
- **Regressions:** Positive: an irrigated field gets a deadline row before day
  280. Negative: a dryland field gets none.

### FB-11-16 - Low - `waterOpsAlerts` entries carry no enabling tool or deadline

- **File/symbol:** `src/farmbench/engine/water-operations.ts#waterOpsAlerts`.
- **Before/after:** frost-due and trough-freezing alerts are
  `{id, kind, message, severity}`; the observation fan-in cannot infer a tool
  from the text, so no `enablingTool` is published.
- **Fix:** add `enablingTool: 'manage_water_ops'` (and the target day for frost).
- **Regressions:** Positive: each alert resolves to a registered tool through
  `noticeEnablingTool`. Negative: no phantom tool is named.

### FB-11-17 - Low - Winterisation versus burst asymmetry (prior F-11-03)

- **File/symbol:** `water-rights.ts#WINTERISATION_COST_CENTS`,
  `#BURST_PIPE_REPAIR_COST_CENTS`, `#BURST_REPAIR_WINDOW_DAYS`.
- **Before/after:** unchanged 6,000 / 65,000 / 21. `get_winterisation_status`
  discloses the 65,000 but the observation alert does not.
- **Fix:** quote the burst exposure in the overdue alert.
- **Regressions:** Positive: the alert text contains the 65,000c figure once.
  Negative: no second penalty is added.

### FB-11-18 - Low - Two heater authorities disagree

- **File/symbol:** `water-operations.ts#stockWaterHeated` (herd flag, paddock
  `waterHeated`, heated-trough list, same-day clear) versus
  `livestock-tick-helpers.ts#waterAvailabilityForHerd` (herd flag and
  heated-trough list only).
- **Before/after:** a paddock with `waterHeated: true` makes `waterSystemStatus`
  treat the trough as heated while the herd tick's drinkable share still freezes.
- **Fix:** share one `heatedForHerd(state, herd, day)` authority.
- **Regressions:** Positive: a paddock heater zeroes both freeze shares.
  Negative: no heater keeps both at the weather fraction.

### FB-11-19 - Low - Well condition has no wear path, so `test_well` is never forced

- **File/symbol:** `src/farmbench/tools/registry/water.ts` `test_well`
  (+5 condition, 25,000c); no Night wear writer on `WaterState.wells`.
- **Before/after:** a well stays at condition 100 forever unless purchased
  lower; the paid test is optional forever.
- **Fix:** either add a bounded annual condition decay to the well seam or label
  the test as optional maintenance in its description.
- **Regressions:** Positive: after a year the well condition is bounded and the
  test restores it. Negative: no test means no cash posting.
