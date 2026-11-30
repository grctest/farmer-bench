# Findings and fixes — combines and headers

Severity: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance/valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

- Prior F-01 (combine/header/grain fire has no live ignition caller): RESOLVED. Night `rollMachineFireIgnition` under `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY` (0.02) in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, local `settleMachineFireLoss`, and `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` with `machineFireRecoveryQuoteCents` and `MACHINE_FIRE_CLEANUP_COST_CENTS` (4,500c). Applies to combines/headers as machines with idempotent history and cash gating.
- Prior F-03 (tank-full starvation ordering under duplicate completion/Night replay): RESOLVED as wired. `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` plus `#storedQuantityInStructure`, public `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`, deterministic `src/farmbench/engine/harvest.ts#harvestToInventory` lots, and `src/farmbench/engine/harvest.ts#hasCombineLossApplied` consumed in Night `applyCombineLoss` so replay skips settled lots.
- Prior F-05 (header-hour clocks / header-only breakage): RESOLVED. Headers receive shared progressed hours and now carry a part-specific hazard: `src/farmbench/engine/machinery.ts#headerBreakageHazard` with `#isHeaderMachine`, consumed in `createMachinerySystem`, distinct from the generic `rollBreakdown` path.
- Prior calibration/repair/sale gaps: RESOLVED as wired. `calibrationOverdue`/`UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`/`calibrationFuelUpliftPct` with Night `applyCalibrationConsequences`; `combineRotorLossPct`/`crackedGrainDockPct`/`combineLossFromSettings`/`hasCombineLossApplied` with Night `applyCombineLoss`; `rockIngestionOutcome`/`ROCK_INGESTION_DAMAGE_CENTS`/`ROCK_INGESTION_DOWNTIME_DAYS`/`applyHarvestDowntime`; `estimateFieldHarvestMoisturePct`/`moistureCoupledHarvestLossPct`; `stoneBruiseDockagePct`/`stoneDamageProbability`/`isStoneSensitiveCrop`; full repair chain and shop jobs; `machineSaleQuoteCents`/`auctionSettlement`/`forcedLiquidationNav`.
- Do not re-assert these gaps; the gates above verify them closed.

## Open findings

### F-C4 — Medium: wet-grain cross-lot heating contagion inside one structure is partial (carried, narrowed)

- Finding: wet-lot risk is modeled (`mycotoxinRiskIndex`, `effectiveGradeForLot`), but explicit coupling by which a heating wet lot degrades adjacent clean lots in the same bin was not verified; adjacent clean lots may not inherit risk without a documented rule.
- Exact file/symbol: `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot`; MISSING — verified co-storage contagion coupling rule.
- Fix: document or enforce the co-storage coupling rule (shared-structure heating spread vs documented isolation).
- Positive regression: dried lot stored alone keeps grade with no heating flag.
- Negative regression: store wet plus clean lots in one bin; assert heating observation and grade consequence on both, or assert documented isolation with no silent spread.

### F-C2 — Low: grain-path cleanout between crops has no harvest-specific record (carried, narrowed)

- Finding: cutterbar/auger/elevator/tank cleanout between crops rides the generic implement-fouling seam (`implementFoulingPct`, `cleanImplementToolEntry`); no harvest-specific cleanout record with specialty-cleanout time was verified, so the time/grade consequence is generic rather than crop-pair-specific.
- Exact file/symbol: `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`, `#cleanImplementToolEntry`; MISSING — verified harvest-specific grain-path cleanout record and caller in harvest completion.
- Fix: add a grain-path cleanout record consumed by `applyHarvestCompletion`, or document generic-seam intent.
- Positive regression: cleaned path preserves specialty grade with bounded cleanout cost.
- Negative regression: harvest soybean after corn without cleanout; assert contamination persists to the lot plus dockage at every outlet.

## Verified as current (not findings)

- Catalog ids and scopes (`combine_class7`, `combine_class9`, `grain_header_20ft`, `corn_header_8row`; `EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`; `buildStartingState`).
- Pairing and compatibility (`configureMachineToolEntry`, `checkMachineConfigure`, `headerCoversCrop`, `headerCompatibilityForCrop`, `headerMismatchAtOrder`, `constructAttachmentGate`, `IMPLEMENT_INCOMPATIBLE`).
- Harvest settlement (`applyHarvestCompletion`, `postHarvestLedger` pattern, `combineLossFromSettings`, `hasCombineLossApplied`, `harvestToInventory`, `applyHarvestDowntime`, rock constants, moisture pair, stone trio, `settledLotPriceCents`, `effectiveGradeForLot`).
- Tank and storage (`unloadGrainToolEntry`, `storageCapacityAvailable`, `storedQuantityInStructure`, `grainTankCapacityBu`/`grainTankBu`, `storageStructureId`).
- Wear/breakdown/cold (`applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `machineWorkRateFactor`, `machineHoursUntilService`, `machineServiceOverdue`, intervals, `machineryNeglectUpliftPct`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`).
- Fire/spill (`MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineSpills`, `applyMachineFireDamage`, `recordMachineSpill`, `containMachineSpill`, `cleanMachineSpill`, `machineSpillCleanupQuoteCents`, `machineSpillSpreadShare`, `settleMachineFireCleanup`, `machineFireRecoveryQuoteCents`, `MACHINE_FIRE_CLEANUP_COST_CENTS`).
- Repair/shop/scheduler/ledger/NAV (full repair chain, `orderParts`/`openRepairJob`/`completeRepairJob`/`maintenanceDue`, scheduler trio plus `operatorQualifiedForOperation`/`autoResumeDecision`/`customHireWindowAvailable`/`quoteCustomHireReplacement`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `machineSaleQuoteCents`, `auctionSettlement`, lay-up year scope, `assessWorkWindow`).
