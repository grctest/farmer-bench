# Findings and fixes - combines and headers

Evidence classes: **source-verified** (current `src/farmbench/**`),
**committed-artifact** (`equipment.json`, `lat.md/`, `README.md`,
`CHANGELOG.md`), **runtime-probed** (none), **historical** (prior reports in this
folder). Runtime was not re-probed; no tests, lint, typecheck, `lat check`, full
checks or providers were run.

## Resolved since prior audit

No prior finding is resolved. Each was re-checked against current source.

| Prior id | Severity | Status | Current evidence |
|---|---|---|---|
| F-04-01 opening combine has no grain-tank seam | Medium | **Still open** | `scenario.ts#buildStartingState` (starting-fleet map, lines 586-620) stamps no `grainTankCapacityBu`; only `machinery.ts` buy (1223-1226) and lease (1888) stamp it. Tracked here as F-04-14. |
| F-04-02 rock ingestion ignores stone-load magnitude | Low | **Still open** | `harvest.ts#rockIngestionOutcome` (516-527) takes a boolean `rockPresent` and returns the flat `ROCK_INGESTION_DAMAGE_CENTS` 25,000 / 2 days; stone-strike damage in `crop-completion-harvest.ts#postHarvestLedger` (498-552) remains magnitude-sensitive, so the two rock prices disagree. Tracked here as F-04-19. |
| F-04-03 header with no fleet record is not condition-gated | Low | **Still open** (severity raised to Medium) | `scheduler/machine-capability.ts#machineCapabilityVerdict` resolves `harvestHeaderMachine` from the fleet and skips the condition check when it is absent (201-233), while `headerRecord` comes from the catalog (830-933); `registry-work-order-harvest.ts#createHarvestWorkOrder` only checks the catalog (408-439). Tracked here as F-04-17. |

## Open findings

### F-04-11 - High - Zoned harvest skips acknowledged header-mismatch loss and dockage

- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
  (`case 'harvest'`) -> `#settleZonedHarvest` -> `src/farmbench/engine/crop-zones.ts#harvestZone`.
  Contrast `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (`headerMismatch: effectHeaderMismatch(effectData)` at 1432) and
  `src/farmbench/engine/harvest.ts#harvestToInventory` (839-846) with
  `#headerMismatchOutcome` (453-467), `#HEADER_MISMATCH_LOSS_PCT` (436),
  `#HEADER_MISMATCH_DOCKAGE_RATE` (439).
- **Caller chain:** `harvest_field` -> `createZonedHarvestWorkOrder`
  (stamps `headerMismatch: true` when `mismatchOverride` acknowledges a mismatch)
  -> activation (`machineCapabilityVerdict` reads it at 838) -> scheduler zone
  commit -> `applyZoneDECommit` -> `harvestZone`. The whole-field completion is
  deliberately skipped for zoned D/E orders in `scheduler/index.ts` (2644-2677).
- **Persisted before/after:** before, `order.effectData.headerMismatch === true`
  and no lot exists. After, the zone lot (`L-<field>-<zone>-<crop>-Y<year>`) is
  minted with the full mismatch-free quantity and value; nothing on the lot
  records the acknowledged mismatch. On the whole-field path the same order
  would mint quantity `floor(base x 0.82)` and reduce per-unit value by 5% of
  the reference price.
- **Ledger/NAV effect:** no cash entry either way; inventory and therefore NAV
  is over-stated on the zoned path relative to whole-field for the same stand,
  and the acknowledged override is a free pass.
- **Evidence class:** source-verified.
- **Exact fix:** read the persisted acknowledgement in the zoned settlement and
  price it once. Concretely: in `crop-zone-commit.ts` pass
  `headerMismatch: effectHeaderMismatch(order.effectData ?? {})` into
  `harvestZone`, and in `harvestZone` apply
  `headerMismatchOutcome(true/false, valueCentsPerUnit)` to both quantity
  (`x (1 - lossPct/100)`) and per-unit value (minus `dockageCentsPerBu`),
  recording `headerMismatch` on the lot's harvest report. Alternatively refuse
  `mismatchOverride` on zoned orders; the current half-gate is the defect.
- **Regressions:**
  - Negative: book a zoned corn harvest with `corn_header_8row` on a
    non-compatible crop stand and `mismatchOverride: true`; complete the order.
    Assert the lot quantity equals `floor(base x 0.82)`, the per-unit value is
    docked by `round(price x 0.05)`, and a mismatch marker is on the lot.
  - Positive: the same stand with a compatible header yields the base quantity
    and no dockage, and whole-field versus zoned settlement of the same stand
    produce equal lot value.

### F-04-12 - High - Zoned harvest skips rock ingestion and stone dockage

- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
  (`case 'harvest'`) has no rock/stone read (grep count 0 for
  stone|rock|grainTank|header in that file). Contrast
  `crop-completion-harvest.ts#applyHarvestCompletion` (1072-1088 rock outcome,
  911-916 stone dockage, 498-573 repair/condition posts) and
  `harvest.ts#rockIngestionOutcome` (516-527), `#ROCK_INGESTION_DAMAGE_CENTS`
  (500), `#ROCK_INGESTION_DOWNTIME_DAYS` (503), `#applyHarvestDowntime`
  (534-563); `soil-grading.ts#stoneBruiseDockagePct` (324) and
  `#stoneDamageProbability` (330) via `soil.ts`.
- **Caller chain:** same as F-04-11. `rockTrapEngaged` is never passed by the
  scheduler completion call (`crop-completion.ts#applyCropWorkOrderCompletion`
  -> `applyHarvestCompletion` sixth argument), and no tool writes
  `rockTrap.engaged`.
- **Persisted before/after:** before, `field.stoneLoad > 0`, combine has
  `readyTick` absent and condition unchanged. After a zoned harvest, the lot is
  minted with no stone reduction, the combine has no downtime, no condition
  loss, and no `repairs` posting. Whole-field would set `readyTick = ticks + 8`,
  `outOfService: true`, `partsStatus: 'ordered'`, `workshopJobId: ROCK-<tick>`
  and post 25,000c.
- **Ledger/NAV effect:** 25,000c repairs/cash debit and condition-scaled resale
  loss are absent; NAV over-states both inventory and machinery.
- **Evidence class:** source-verified.
- **Fix:** extract the rock/stone block of `applyHarvestCompletion` into one
  shared helper (for example `harvest.ts#settleRockAndStoneHarvest(input)`) and
  call it from the zoned commit with the zone's stone truth and the persisted
  trap state; pass the resulting downtime through `applyHarvestDowntime` on the
  bound combine. Keep the helper's once-only ledger keys so completion and Night
  cannot double-post.
- **Regressions:**
  - Negative: opening field with `stoneLoad >= 1`, zoned harvest with a combine,
    trap not engaged. Assert combine `readyTick = tick + 8`, `outOfService`
    true, a 25,000c repairs/cash posting, and lot quantity below the no-stone
    baseline; for a stone-sensitive crop assert condition fell.
  - Positive: `stoneLoad = 0` (or an engaged trap through a real setter) yields
    no downtime, no repair posting and the baseline lot quantity.

### F-04-13 - Medium - Zoned harvest never accrues the grain tank and has no bin-full pause

- **File/symbol:** `crop-zone-commit.ts#applyZoneDECommit` (`case 'harvest'`)
  versus `crop-completion-harvest.ts#applyHarvestCompletion` tank accrual
  (1683-1703) and `BIN_FULL` requeue (680-737);
  `scheduler/machine-capability.ts#machineCapabilityVerdict` `GRAIN_TANK_FULL`
  (321-337).
- **Caller chain:** zoned harvest completion as F-04-11; tank gate read at
  activation/auto-dispatch.
- **Persisted before/after:** a purchased `combine_class9` has
  `grainTankCapacityBu: 420, grainTankBu: 0`; after any number of zoned
  harvests it remains 0 and no `BIN_FULL` pause is written even when every
  bushel bin is full.
- **Ledger/NAV effect:** no direct cash; the harvest-starvation and unload
  logistics consequences are unreachable on the default path.
- **Evidence class:** source-verified.
- **Fix:** in the zoned harvest commit, accrue the tank from the minted zone
  lot (same cap and floor as the whole-field writer) and run the same bin
  capacity check before minting; if storage is intentionally not required,
  remove the whole-field `BIN_FULL` pause so both paths agree and document it.
- **Regressions:**
  - Negative: buy `combine_class9`, harvest zones until 420 bu; assert
    `GRAIN_TANK_FULL` refuses the next bind and `unload_grain` drains it.
  - Positive: unload after each zone; harvest continues and no lot is
    duplicated.

### F-04-14 - Medium - Opening combine has no grain-tank seam (prior F-04-01)

- **File/symbol:** `src/farmbench/engine/scenario.ts#buildStartingState`
  (starting-fleet map, 586-620) versus `tools/registry/machinery.ts` buy
  (1223-1226) and lease (1888). Consumer: `machinery-logistics.ts#unloadGrainToolEntry`
  (638-643), `machine-capability.ts` (321-337), `crop-completion-harvest.ts`
  (1683-1703).
- **Caller chain:** `unload_grain` -> refuse when `grainTankCapacityBu`
  undefined; harvest binding -> tank gate skipped; harvest completion -> tank
  accrual skipped.
- **Persisted before/after:** opening `combine_class7` has catalog
  `grain_tank_bu: 350` but no persisted capacity or level; `unload_grain`
  returns `VALIDATION_ERROR: machine has no grain tank`. A purchased class 9
  has both fields.
- **Ledger/NAV effect:** none direct; the documented tank-full/unload chain and
  its truck logistics cannot run on the opening fleet.
- **Evidence class:** source-verified.
- **Fix:** in `buildStartingState`, for each starting machine whose catalog row
  has a positive `grain_tank_bu`, stamp
  `{ grainTankCapacityBu: row.grain_tank_bu, grainTankBu: 0 }` - the same rule
  as buy/lease. Also surface `grainTankBu`/capacity in `get_machinery_status`.
- **Regressions:**
  - Negative: harvest more than 350 bu with the opening combine; assert
    `GRAIN_TANK_FULL` blocks rebinding and `get_machinery_status` shows the
    level/capacity.
  - Positive: `unload_grain` moves the onboard bushels into a bushel bin,
    clears the gate, and a partial unload leaves a `-REMAINDER` lot that still
    resolves to the harvest order.

### F-04-15 - Medium - Machine-spill seam has no producer or containment action

- **File/symbol:** `src/farmbench/engine/machinery.ts#recordMachineSpill`
  (2346) and `#containMachineSpill` (2377) have no caller outside the module;
  `machinery-system.ts#settleMachineSpills` (2005) consumes a `machine.spill`
  that nothing writes; `machinery.ts#machineSpillObservation` (2447) and
  `#machineSpillCleanupQuoteCents` (2396) are unreachable.
- **Caller chain:** none. No tool in `src/farmbench/tools` references
  `recordMachineSpill`, `containMachineSpill` or `spill`.
- **Persisted before/after:** `machine.spill` is always undefined; no spill
  observation, violation, spread field, worker exposure, or cleanup posting can
  occur.
- **Ledger/NAV effect:** no cleanup/containment cost can post; no soil/water
  exposure record.
- **Evidence class:** source-verified.
- **Fix:** wire a bounded producer into an existing failure settlement (for
  example the hydraulic/header-break branch of the machinery Night pass) calling
  `recordMachineSpill(machine, kind, litres, tick)`, and add a public
  contain/clean action (new tool action or `repair_machine` extension) that
  calls `containMachineSpill` and lets `settleMachineSpills` post its quote once.
- **Regressions:**
  - Negative: force a hydraulic failure; assert a spill record, a
    `MACHINE_SPILL` notice, an uncontained violation at or above the reporting
    threshold, and exactly one cleanup posting after containment.
  - Positive: contain within the deadline; assert 2,800c containment plus the
    quote once, spread share 0.25, and a second clean is a no-op.

### F-04-16 - Medium - Combine grain-path cleanout is helper-only; no cleaning tool for combines or headers

- **File/symbol:** `src/farmbench/engine/harvest.ts#recordGrainPathCleanout`
  (710), `#grainPathCleanoutMetFor` (779), `#GRAIN_PATH_STAGES` (656),
  `#GRAIN_PATH_CLEANOUT_HOURS_REQUIRED` (670). No caller outside `harvest.ts`.
  `tools/registry/machinery-logistics.ts#CLEANABLE_KINDS` (399) is
  `{tillage, planter}`, so `clean_implement` refuses a combine or header.
  `harvestToInventory` reads `grainPathCleanoutMet` only as a caller field.
- **Caller chain:** none records a cleanout; no harvest caller passes
  `grainPathCleanoutMetFor(...)` into `harvestToInventory`.
- **Persisted before/after:** no `GRAINPATH-<year>-<day>-<machine>` record, no
  `grainPathCleanoutMet` on a lot, no cleanout hours or cost.
- **Ledger/NAV effect:** no cleanout cost; a specialty programme premium can be
  paid on a contaminated path.
- **Evidence class:** source-verified.
- **Fix:** add a grain-path cleanout action (extend `clean_implement` to
  `combine`/`header` kinds or add `clean_grain_path`) that charges the four
  stages x 0.5 h through the worker path and calls `recordGrainPathCleanout`;
  at harvest, pass `grainPathCleanoutMetFor(records, machineId, clock)` for
  specialty lots and apply the existing programme drop or a dock when unmet.
- **Regressions:**
  - Negative: specialty-contract harvest with no cleanout record; assert the
    programme claim is dropped or docked and the notice names the cleaning tool.
  - Positive: clean all four stages within 30 days; assert the programme is
    retained and the cleanout is charged once per machine/day.

### F-04-17 - Medium - Catalog header with no fleet record is accepted and evades condition/wear gates (prior F-04-03)

- **File/symbol:** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  (harvest header fleet lookup 201-233; catalog header record 830-933);
  `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
  (header catalog lookup 408-439). `configure_machine` does require a fleet
  record via `resolveFleetBinding` (`machinery-configure.ts` 46-141), but the
  order path does not.
- **Caller chain:** `harvest_field {headerId}` -> catalog-only lookup -> order
  effect `headerId` -> binding gate uses catalog row for crop scope and finds no
  fleet row for condition -> `workingHeaderMachineId` returns undefined (no
  wear).
- **Persisted before/after:** a catalog header id that is not owned can be
  named on an order; the order binds, the header takes no wear, no service
  clock, no breakage roll, and a grounded header can be bypassed by naming an
  unowned copy.
- **Ledger/NAV effect:** avoids header purchase, upkeep and repair; no asset
  wear.
- **Evidence class:** source-verified.
- **Fix:** resolve the named header through `state.machinery.machines` by
  `machineId` or `equipmentId` at order creation and activation, refusing
  `UNKNOWN_MACHINE` (or `IMPLEMENT_INCOMPATIBLE` with `enablingTool:
  'buy_machine'`) when no fleet row exists; keep the catalog row only for crop
  scope.
- **Regressions:**
  - Negative: harvest with `headerId: 'grain_header_20ft'` when the fleet has
    no such machine; assert refusal before booking.
  - Positive: an owned header binds, wears, and when grounded blocks the order
    with `MACHINE_OUT_OF_SERVICE`.

### F-04-18 - Medium - Header attached via configure_machine takes no wear

- **File/symbol:** `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId`
  (239-255) reads only `order.effectData.headerId ?? order.configuredHeaderId`.
  `machineCapabilityVerdict` (201-207) additionally reads `machine.headerId`
  and `machine.configure?.headerId`, which `configure_machine` writes
  (`machinery-configure.ts` 663-673).
- **Caller chain:** `configure_machine {machineId: combine, headerId: header}`
  -> `machine.headerId` persisted -> `harvest_field` without `headerId` ->
  capability gate sees the header but the wear pass does not.
- **Persisted before/after:** header `engineHours`/`condition` unchanged after a
  full harvest; no `headerBreakageHazard` roll; combine wears alone.
- **Ledger/NAV effect:** header condition and NAV stay high with no repair cost.
- **Evidence class:** source-verified.
- **Fix:** include `machine.headerId ?? machine.configure?.headerId` in
  `workingHeaderMachineId` (falling back only when the order names no header),
  so the same header identity drives capability and wear.
- **Regressions:**
  - Negative: attach a header, harvest without naming it; assert header hours
    and condition changed and a breakage roll can fire.
  - Positive: an order that names the header still wears it exactly once (no
    double hours from both sources).

### F-04-19 - Low - Rock-ingestion repair is flat, needs no bound machine, and restores no condition (prior F-04-02)

- **File/symbol:** `src/farmbench/engine/harvest.ts#rockIngestionOutcome`
  (516-527) takes a boolean `rockPresent` and returns the flat 25,000c/2 days;
  `crop-completion-harvest.ts#postHarvestLedger` (553-573) posts the repair
  regardless of `order.machineId`; `harvest.ts#applyHarvestDowntime` (534-563)
  no-ops on a null machine.
- **Caller chain:** harvest completion -> `rockIngestionOutcome({trapEngaged,
  rockPresent: field.stoneLoad > 0})` -> `postHarvestLedger` repairs post ->
  `applyHarvestDowntime`.
- **Persisted before/after:** hand harvest (machineId null) on a stony field
  posts a 25,000c repairs/cash entry with no machine change; stone load 1 and 3
  cost the same, while the separate stone-strike charge scales with load.
- **Ledger/NAV effect:** 25,000c expense with no asset restoration; over-charge
  for hand harvest and under-charge for severe stone load.
- **Evidence class:** source-verified.
- **Fix:** gate the repair on a resolved harvest machine, scale the bill by
  stone load (or document the flat fee as a deliberate downtime charge), and
  route the condition repair through `applyIdempotentRepair` so cash and
  condition agree.
- **Regressions:**
  - Negative: hand-harvest pumpkin on `stoneLoad 3` with `machineId: null`;
    assert no repairs posting. Machine harvest at `stoneLoad 3` costs more than
    at `stoneLoad 1` (or the documented flat amount with a matching condition
    repair).
  - Positive: `stoneLoad 0`, or an engaged trap through a real setter, yields no
    debit and no downtime.

### F-04-20 - Low - Attached header can be sold or auctioned while the combine is working

- **File/symbol:** `src/farmbench/tools/registry/machinery.ts` `sell_machine`
  in-use guard (1504) uses `boundMachineIds`; `machinery-auction.ts`
  `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction`
  (57, 181, 445) do the same. `scheduler/work-orders.ts#boundMachineIds` (1798)
  returns only `order.machineId`; `#boundAttachmentIds` (1805) exists but no
  header id is collected.
- **Caller chain:** `configure_machine` attaches header -> harvest order active
  -> `sell_machine {machineId: header}` succeeds.
- **Persisted before/after:** header removed from `state.machinery.machines`
  and cash/proceeds posted while `machine.headerId` on the combine and the
  active order still reference it; the harvest continues using a sold header.
- **Ledger/NAV effect:** sale proceeds post and the header leaves NAV while its
  use continues; potential double benefit.
- **Evidence class:** source-verified.
- **Fix:** extend the in-use guard to header/attachment ids referenced by live
  orders or by `machine.headerId`/`configure.headerId`, refusing
  `MACHINE_IN_USE` with `enablingTool: 'cancel_work_order'`.
- **Regressions:**
  - Negative: sell the attached header during an active harvest; assert
    `MACHINE_IN_USE`.
  - Positive: after the order ends or is cancelled, the sale succeeds and the
    auction settlement posts once.

### F-04-21 - Low - Header can never be the fire target

- **File/symbol:** `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`
  (1690-1699) considers `order.machineId` and `workingMachineId` only;
  `src/farmbench/engine/events.ts#fireTargetMachineId` (131-145) picks the bound
  power unit or `machines[0]`.
- **Caller chain:** Night fire roll and catalog fire event.
- **Persisted before/after:** a header never receives `lastFireEventId`,
  condition loss or `readyTick` from fire; `machineFireRecoveryQuoteCents` on a
  header is never reached.
- **Ledger/NAV effect:** no header fire loss or cleanup.
- **Evidence class:** source-verified.
- **Fix:** resolve the working header as an ignition candidate (include
  `workingHeaderMachineId`), or state explicitly in the observation that headers
  cannot ignite and delete the unreachable header fire branch.
- **Regressions:**
  - Negative: with a seeded fire draw on the header id, assert header condition
    loss, `outOfService`, and one once-keyed loss post.
  - Positive: a power-unit fire still settles once and does not stack a second
    loss on the header in the same event.

### F-04-22 - Low - Fire cleanup is silently deferred when cash is short

- **File/symbol:** `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`
  (848-850 returns `INSUFFICIENT_FUNDS`);
  `src/farmbench/engine/machinery-system.ts#settleMachineFireCleanupsAtNight`
  via `emergency-response.ts#settleMachineFireCleanupsAtNight` (591-608)
  ignores the code and emits no notice. `lastFireEventId` persists.
- **Caller chain:** Night fire -> `applyMachineFireDamage` stamps
  `lastFireEventId` -> Night cleanup attempt retried until cash suffices.
- **Persisted before/after:** no cleanup posting and no alert while cash <
  4,500c; a later Night posts it (once-keyed) when cash is available.
- **Ledger/NAV effect:** an undisclosed 4,500c liability; no double post.
- **Evidence class:** source-verified.
- **Fix:** when the settlement returns `INSUFFICIENT_FUNDS`, add a once-per-fire
  notice (`FIRE_CLEANUP_DEFERRED`) naming `borrow_operating_line`/`sell_spot`
  and the required cents.
- **Regressions:**
  - Negative: fire with cash below 4,500c; assert a deferral notice and zero
    post; then raise cash and assert exactly one 4,500c post.
  - Positive: sufficient cash yields one post and no deferral notice.

### F-04-23 - Low - No combine-specific calibration alert

- **File/symbol:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`
  (1215-1477) raises sprayer, planter, irrigation, cultivator-depth, mower,
  baler and tyre notices but none for `combine`. The combine-overdue effect is
  silent in `crop-completion-harvest.ts` `baseRotorLossPct` (1023-1031) and in
  `calibration.ts#calibrationFuelUpliftPct` (375-390,
  `UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT` 281).
- **Caller chain:** harvest progress -> calibration overdue -> silent 2% base
  rotor loss and 5% fuel uplift.
- **Persisted before/after:** `calibrationDays.combine` absent; no notice; lot
  and fuel costs silently worse.
- **Ledger/NAV effect:** silent fuel expense and yield loss.
- **Evidence class:** source-verified.
- **Fix:** add a `COMBINE_UNCALIBRATED` notice (once per order/day) with
  `enablingTool: 'calibrate_equipment'` and the combine kind when
  `calibrationOverdue('combine', ...)` is true for a harvest power unit.
- **Regressions:**
  - Negative: overdue combine harvests; assert the notice names
    `calibrate_equipment`; calibrating clears it on the next pass.
  - Positive: calibrated combine emits no notice.

### F-04-24 - Low - Zoned grain lot id is not order-unique

- **File/symbol:** `src/farmbench/engine/crop-zones.ts#harvestZone` (1392):
  `lotId = L-<fieldId>-<zoneId>-<cropId>-Y<yearIndex>` with a cut suffix only
  for flowers.
- **Caller chain:** `applyZoneDECommit` -> `harvestZone`; a second harvest of
  the same zone/crop in the same crop year (for example a failed stand
  replanted and harvested again) reproduces the id.
- **Persisted before/after:** two inventory rows with the same id after the
  second harvest; the invariant hub's id-uniqueness check can reject the tick,
  or a later sale/removal can target both.
- **Ledger/NAV effect:** duplicate or ambiguous inventory valuation.
- **Evidence class:** source-verified.
- **Fix:** include the order id or a persisted per-zone harvest sequence in the
  lot id (for example `...-Y<year>-<order.id>`), preserving the flower cut
  suffix.
- **Regressions:**
  - Negative: harvest a zone, replant the same crop, harvest again; assert two
    distinct lot ids and both quantities are saleable.
  - Positive: one harvest still yields a deterministic id for the same order on
    replay.
