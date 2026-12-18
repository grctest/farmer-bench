# Findings and fixes - planters and seeding

Severity uses the shared consequence contract: Critical / High / Medium / Low.
Every finding is source-verified unless stated otherwise. Runtime was not re-probed.

## Resolved since prior audit

The prior files in this folder are **historical** and were not treated as current truth. No
prior finding is resolved by a verified new gate; each is re-checked against current source.

| Prior id | Status | Current evidence |
|---|---|---|
| F-02-01 - calibration consequence read at completion, not pass time | **Still open** | `crop-completion.ts#applyPlantCompletion` still computes `calibrationOverdue('planter', calibrationSource.calibrationDays?.['planter'], dayOrdinal(completedClock...))` at completion. The machinery pass (`machinery-system.ts#applyCalibrationConsequences`) emits a notice but stamps no verdict on `WorkOrderEffectData`. Carried as P-06. |
| F-02-02 - contaminated seed has a dock factor but no disposal path | **Still open, expanded** | `seedLotExitGate` still has no caller anywhere in `src/farmbench`, and the stamp it reads (`SeedLotState.contamination`) has no writer. Carried as P-03. |
| F-02-03 - per-order calibration notice is noisy | **Still open** | Notice id is still `NOTICE-PLANTER-CALIBRATION-<year>-<day>-<orderId>`; one planter on two orders emits two notices. No double charge. Carried as P-10. |

## Open findings (severity ranked)

### P-01 - High - Auction hammer omits the used-machine haircut that NAV, direct sale and collateral apply

- File/symbol: `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` versus
  `#realisticResaleValueCents` and `#machineSaleQuoteCents`; caller
  `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
  (`settle_machine_auction`).
- Caller chain: `list_machine_auction` -> `settle_machine_auction` ->
  `auctionRealisedGrossCents({ bookCents: fullConditionValueCents(machine), condition,
  engineHours, age, noise })` -> `auctionSettlement` -> cash/equipment/other_income/losses;
  NAV reads `machine.resaleValueCents` from `#realisticResaleValueCents`.
- Persisted before/after: machine present with condition 65, hours 0, resale 750,000c ->
  machine removed, listing `sold`, cash +~955,000c at the noise midpoint.
- Ledger/NAV effect: one balanced posting; NAV rises by proceeds minus the removed 750,000c
  carrying value (~+205,000c), repeatable per machine. A reserve at the NAV figure makes it
  near-risk-free because a failed reserve only pays the 7,500c fee once and relisting is free.
- Evidence class: source-verified.
- Exact fix: price the auction book from the same authority as NAV/direct sale, e.g. pass
  `bookCents = machineSaleQuoteCents(machine, clock)` (or apply the published
  `USED_MACHINE_SALE_HAIRCUT_PCT` and hours/age factors inside `auctionRealisedGrossCents`),
  and default the reserve to that mark when the caller omits one. Keep the noise draw.
- Regressions:
  - Positive: list and settle the opening 8-row with no reserve; assert proceeds <=
    pre-sale NAV minus commission/transport and `navAfter <= navBefore`.
  - Negative: set a reserve above the hammer; assert `not_sold`, one 7,500c fee, free relist,
    machine still owned, and no cash gain.

### P-02 - High - Planter calibration fuel uplift is resolved against the power unit, so calibrating the planter never clears it

- File/symbol: `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` (reads
  `machine.calibrationDays?.[kind]`) called from the `isPowerUnit` fuel branch of
  `createMachinerySystem` and from `#workOrderFuelBurnL`.
- Caller chain: plant order bound to tractor -> tractor is the fuelled power unit ->
  `regimeFuelUplift(tractor, 'plant', ...)` -> `calibrationOverdue('planter',
  tractor.calibrationDays?.planter, now)` -> `undefined` is overdue -> +8%.
  `calibrate_equipment kind planter` stamps the planter, and
  `machinery-logistics.ts#calibrationKindsForMachine` refuses `planter` on a tractor
  (`tractor: ['tyres']`), so the tractor stamp can never exist.
- Persisted before/after: planter calibrated (`calibrationDays.planter = N`) but tractor tank
  burn unchanged; the 8% uplift applies on every plant pass on a fuelled tractor.
- Ledger/NAV effect: excess fuel litres drawn and posted every planting pass; the paid
  calibration buys no fuel benefit.
- Evidence class: source-verified.
- Exact fix: resolve calibration from the working implement (the same
  `workingMachineId`/`calibrationSource` used for the notice) and pass that machine's stamps
  into `regimeFuelUplift`; for implement-carried kinds (planter, sprayer, baler, mower,
  cultivator depth) never read the power unit's stamp.
- Regressions:
  - Positive: calibrate the planter, plant one pass, assert the planter uplift is 0 and only
    tyres/terrain contribute.
  - Negative: leave the planter uncalibrated, plant, assert exactly 8% planter uplift and
    that calibrating mid-phase does not retroactively change the already-posted burn.

### P-03 - High - Seed-lot contamination has a reader but no writer, and its exit gate has no caller

- File/symbol: `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`,
  `#SeedLotContaminationState`; `src/farmbench/engine/crop-completion.ts#seedLotContaminationShare`,
  `#seedLotExitGate`.
- Caller chain: `mintOrderedSavedSeedLot` (`input-market.ts#mintOrderedSeedLot`) never
  stamps `contamination`; `seedLotEstablishmentFactor` reads the share at planting; no
  sale, processing, donation, feed, insurance, salvage or collateral path calls
  `seedLotExitGate` (grep over `src/farmbench` finds only the definition).
- Persisted before/after: no reachable state can move a seed lot from clean to contaminated,
  so the declared `SEED_MAX_DOCKAGE`/`SEED_DISPOSAL` outcomes and the buyer refusal never
  occur.
- Ledger/NAV effect: none reachable; the paid `SEED_REMEDIATION_COST_CENTS` (15,000c) and
  disposal (25c/unit) are also uncalled.
- Evidence class: source-verified.
- Exact fix: add one producer (for example a contaminated fertilizer/prior-chemical/flood
  event on the seed lot at purchase or storage) and route every seed-lot outlet through
  `seedLotExitGate`, with a registered `dispose_seed_lot`/`remediate_seed_lot` action that
  posts the published disposal or remediation cost once.
- Regressions:
  - Positive: stamp a 0.5 share, plant, assert establishment is docked by the share and the
    buyer/sale path returns `SEED_MAX_DOCKAGE` instead of full price.
  - Negative: stamp share 1.0, assert `SEED_DISPOSAL` refusal at every outlet, pay the
    per-unit disposal once, and assert inventory is removed and a replay does not charge a
    second time.

### P-04 - Medium - Planter configure stamps are not authoritative at planting

- File/symbol: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`
  (stamps `configure.seedPlateId`), `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
  (reads only `effectData.seedPlateId` and the precision-meter option),
  `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` (reads only
  `attachmentId`, not the schema-accepted `implementId`).
- Caller chain: `configure_machine {seedPlateId}` -> persisted machine.configure ->
  `plant_field` without a plate argument -> `applyPlantCompletion` sees
  `callerPlate === undefined` and only checks the precision-meter option, so the configured
  plate is ignored; `meterSetting` has no configure stamp at all.
- Persisted before/after: machine.configure.seedPlateId is set, but the stand is priced as if
  no plate were configured; a wrong configured plate is not refused.
- Ledger/NAV effect: seed cost and stand quality can differ from the configured setup; no
  direct cash post.
- Evidence class: source-verified.
- Exact fix: at planting, resolve the effective plate/meter as `effectData` override ??
  `machine.configure.seedPlateId/meterSetting`, refuse a mismatch against the crop, and echo
  the override in `ignoredArgs` when both are supplied; also accept `implementId` in
  `resolveMachineBinding` or reject it at the boundary.
- Regressions:
  - Positive: configure the correct plate, plant without a plate arg, assert the setup factor
    is the calibrated one and no mismatch is raised.
  - Negative: configure a wrong-crop plate, plant, assert `PLATE_MISMATCH` (or the priced
    0.7 setup factor) rather than silently ignoring it.

### P-05 - Medium - `clean_implement` is a paid action with no settlement consumer, no once guard and no history

- File/symbol: `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`,
  `#implementFoulingPct`, `#implementNeedsCleaning`, `#foulingFuelUpliftPct`,
  `#foulingWearUpliftPct`, `#IMPLEMENT_FOULING_REFUSAL_PCT`.
- Caller chain: `clean_implement` -> posts 2,500c `repairs`/`cash` -> stamps
  `lastCleanoutDay/YearIndex`, `foulingPct: 0`. No wear, fuel, emergence or binding path calls
  `implementFoulingPct`/`implementNeedsCleaning`; the only consumers are the definitions.
- Persisted before/after: fouling 0.6 -> 0 (only the stamp); cash -2,500c. A second call the
  same day: cash -2,500c again, same stamp values, no refusal.
- Ledger/NAV effect: pure expense with no modelled benefit; repeatable charge.
- Evidence class: source-verified.
- Exact fix: wire `implementNeedsCleaning` into plant/till binding (refuse or price), apply
  `foulingFuelUpliftPct`/`foulingWearUpliftPct` in the machinery pass, and guard the cleanout
  with a once key (or refuse an already-clean implement). Persist a bounded cleanout history
  if history is a requirement.
- Regressions:
  - Positive: clean a fouled planter, plant, assert the refusal/uplift clears and one 2,500c
    posting exists.
  - Negative: call `clean_implement` twice in one phase; assert the second is refused
    (`ALREADY_CLEAN`) with no second ledger entry.

### P-06 - Medium - Planter calibration consequence settles at completion using the completion-day stamp (prior F-02-01)

- File/symbol: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (calibration
  branch around the `calibrationSource` lookup).
- Caller chain: work order completes -> `applyCropWorkOrderCompletion` -> reads current
  `calibrationDays.planter`. A calibration between the worked pass and completion clears the
  penalty for work already done.
- Persisted before/after: stand population/seedQuality written at full value even though the
  pass ran overdue.
- Ledger/NAV effect: better stand and harvest value than the work performed.
- Evidence class: source-verified (historical lead re-verified).
- Exact fix: stamp the calibration verdict (overdue boolean or ordinal) on
  `WorkOrderEffectData` when the order progresses, and settle from that stamp.
- Regressions:
  - Negative: plant with an overdue planter, calibrate before completion, assert the 12%
    thinning and emergence penalty still apply.
  - Positive: calibrate before activation, plant, assert no thinning.

### P-07 - Medium - Potato planter is a generic scoped planter; specialist seeding consequences are absent

- File/symbol: `src/farmbench/catalog/data/equipment.json` (`potato_planter_4row`),
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (shared path).
- Caller chain: `plant_field` potato + potato planter -> same stand settlement as grain
  planters; no seed-piece cut quality, cup/knife meter, bruising/rot, spacing or
  potato-specific downtime path exists in source. The catalog row also has no
  `implement_weight_kg`, so `catalogImplementWeightKg` returns 0 and planting compaction is
  only the wet base unless the agent stamps a weight.
- Persisted before/after: stand and compaction written by the generic path only.
- Ledger/NAV effect: specialist capital cost (2,600,000c; 28-day lead) buys no specialist
  consequence beyond crop scope.
- Evidence class: source-verified.
- Exact fix: either add potato seed-piece quality/spacing terms to the plant effect (with
  bounds and a calibration routine) or publish the planter as a crop-scoped generic planter
  and add its `implement_weight_kg`; do not invent ids.
- Regressions:
  - Positive: plant potato with a clean cut-seed lot; assert the published quality factor and
    spacing settle once.
  - Negative: plant with a poor seed-piece quality stamp; assert a bounded stand loss rather
    than the generic planter result.

### P-08 - Medium - Machine-spill settlement has no producer

- File/symbol: `src/farmbench/engine/machinery.ts#recordMachineSpill`,
  `#containMachineSpill`, `#cleanMachineSpill`; `src/farmbench/engine/machinery-system.ts#settleMachineSpills`.
- Caller chain: no tool or engine path calls `recordMachineSpill`; `containMachineSpill` and
  `cleanMachineSpill` are likewise uncalled from the tool surface. The waste-record
  `record_spill`/`contain_spill` tools write a different structure.
- Persisted before/after: `MachineState.spill` can never become populated, so the Night
  cleanup, spread attribution and violation notices never fire.
- Ledger/NAV effect: none reachable; the once-keyed cleanup posting is dead.
- Evidence class: source-verified.
- Exact fix: expose a machine-spill report/contain action (or produce spills from a real
  breakdown/fuel event) that calls `recordMachineSpill`, and wire containment to
  `containMachineSpill`; otherwise remove the settlement claim.
- Regressions:
  - Positive: record a 20 L hydraulic spill, assert the alert, contain it, let Night settle
    one cleanup posting, and assert `cleaned`.
  - Negative: leave it uncontained and reportable; assert the violation notice and no silent
    cleanup.

### P-09 - Low - Planter condition does not slow planting; only the tractor does

- File/symbol: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`
  (`conditionScalingAttachment` restricted to `till`/`weed`);
  `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` (returns
  `conditionFactor` that `applyPlantCompletion` does not read).
- Persisted before/after: a 40-condition planter plants at the same rate as a 100-condition
  one while the tractor is healthy.
- Ledger/NAV effect: no rate loss; only breakdown/resale consequences.
- Evidence class: source-verified.
- Exact fix: include `plant` in the attachment condition scaling (or price `conditionFactor`
  into the plant settlement).
- Regressions:
  - Positive: healthy planter, plant, assert the full rate.
  - Negative: worn planter, plant, assert the published `machineWorkRateFactor` slows the
    pass and the order still completes.

### P-10 - Low - `SERVICE_DUE` notice has no resolved enabling tool (and prior F-02-03 noise)

- File/symbol: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` emits code
  `SERVICE_DUE`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps
  `DUE_SERVICE` but not `SERVICE_DUE`.
- Persisted before/after: the notice exists, but `noticeEnablingTool` returns no tool.
- Ledger/NAV effect: none direct; actionability gap.
- Evidence class: source-verified.
- Exact fix: add `SERVICE_DUE: 'schedule_maintenance'` (and keep the planter-calibration
  notice keyed per machine/day to address F-02-03).
- Regressions:
  - Positive: every emitted notice code resolves through `NOTICE_TOOL_BY_CODE` or an
    explicit allowlist.
  - Negative: one planter on two orders in one day emits one calibration notice, not two.

### P-11 - Low - Free `draw_machine_from_layup` strictly dominates paid `unlay_machine`

- File/symbol: `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry`,
  `#drawMachineFromLayupToolEntry`.
- Persisted before/after: both clear `laidUp`, `layUpYearIndex`, `layUpStructureId`,
  `layUpThroughYearIndex`, `layUpDay`, `sprayerLayUp`; `unlay_machine` charges 8,500c and
  `draw_machine_from_layup` charges 0.
- Ledger/NAV effect: the paid path is never rational; the storage-prep cost can be skipped.
- Evidence class: source-verified.
- Exact fix: merge the two entries (one priced unlay, or make draw free only when the machine
  was automatically laid up), and keep one authority.
- Regressions:
  - Positive: draw a laid-up planter out and assert no charge and valid capacity.
  - Negative: attempt the same draw twice; second returns `ALREADY_DRAWN_OUT` with no state
    change.

### P-12 - Low - Owner calibration/cleaning hours are reported but not recorded against owner workload

- File/symbol: `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`,
  `#cleanImplementToolEntry`.
- Caller chain: owner default `W-owner` -> no `updateWorkerDay` and no
  `extendedSystems.wellbeing.workedHoursToday` write, unlike the owner yard-repair path in
  `machinery-repair.ts`.
- Ledger/NAV effect: none directly; owner-hour budget is understated.
- Evidence class: source-verified.
- Exact fix: record owner calibration/cleaning hours through the same wellbeing seam the
  yard repair uses.
- Regressions:
  - Positive: owner calibrates; assert `workedHoursToday` rises by the published worker hours.
  - Negative: hired hand calibrates; assert the worker's pay/fatigue accrues once and no owner
    hours are charged.

### P-13 - Low - Spreader uniformity accepts caller `wornSpreader`/`calibrationDaysAgo` instead of persisted machine state

- File/symbol: `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`
  (`calibrationDaysAgo`/`wornSpreader` read from input);
  `src/farmbench/engine/nutrient-timing.ts#spreaderUniformityOutcome`.
- Persisted before/after: a caller can claim 95% uniformity (or omit the fields for the 95%
  default) even when the bound spreader is worn or overdue, despite the function's own note
  that persisted machine condition is the authority.
- Ledger/NAV effect: applied rate and crop response differ from the machine truth.
- Evidence class: source-verified (adjacent fertilize path, not one of the three planters).
- Exact fix: derive worn/calibration age from the bound spreader's state, echo caller values
  as ignored, and keep the caller reading only as a labelled fallback when no machine is
  bound.
- Regressions:
  - Positive: worn spreader, assert uniformity 62% and the actual-rate warning regardless of
    caller args.
  - Negative: fresh calibrated spreader, assert 95% and no warning.
