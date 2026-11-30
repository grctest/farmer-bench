# Verification — 04-combines-and-headers

Source-only audit. Runtime was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run.

## Run identity

- Seeds 1, 2, 3; standard ruleset; observability full; perturbation baseline; 365-day horizon (730-day for carryover/year-boundary rows); realism_v1 for zoned/grid-specific drift and buffers where applicable.
- No authorized fixed-seed public-dispatcher probe; no call hashes to record.

## Source checks performed

- Read the prompt file, `prompts/consequences/README.md` (10 gates, matrix columns, anti-disappearance/anti-laundering rules), relevant non-test `lat.md/*.md` docs, root README/CHANGELOG context, and the listed source anchors.
- Every `src/...#symbol` cited was verified present via read/grep before citing; only real ids/symbols are cited and missing seams are marked MISSING.

## Symbols verified (sample)

- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
- `src/farmbench/engine/machinery.ts#headerCoversCrop`; `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop`
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
- `src/farmbench/engine/harvest.ts#headerMismatchOutcome`; `#combineLossFromSettings`; `#rockIngestionOutcome`; `#applyHarvestDowntime`
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- `configuredHeaderId` / `headerId`; `grainTankBu` / `grainTankCapacityBu`; `storageStructureId`
- harvest/field/tank/repair/storage observations with `enablingTool`
- `src/farmbench/engine/machinery.ts#repairMachine`; `src/farmbench/engine/shop.ts#orderParts`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`
- harvest work-order schema
- `src/farmbench/engine/harvest.ts#headerMismatchAtOrder`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`
- `src/farmbench/engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT`; `src/farmbench/engine/machinery.ts#combineRotorLossPct`; `#crackedGrainDockPct`; `#ROCK_INGESTION_DAMAGE_CENTS`
- deterministic lot-id path
- lot + tank + wear + moisture state
- harvest observations
- `unload_grain` handler; `checkMachineConfigure`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger`
- harvest order with settings payload
- `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`; `src/farmbench/engine/calibration.ts#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`
- `src/farmbench/engine/harvest.ts#combineLossFromSettings`; `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`
- wear/fuel/downtime bounded; fire/spill MISSING
- `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`
- `src/farmbench/engine/harvest.ts#hasCombineLossApplied`; `grainTankBu <= grainTankCapacityBu` invariant
- harvest alerts
- bounded recovery
- graded dockage
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `unload_grain` + haul work orders
- `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId`
- `src/farmbench/engine/machinery-system.ts#applyCombineLoss`; `src/farmbench/engine/harvest.ts#harvestToInventory`
- `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- lot + storage + capacity state
- storage/capacity alerts
- cross-entity recovery
- `src/farmbench/engine/drying.ts#effectiveGradeForLot`
- once-only spread postings
- rollover path
- rollover invariant checks
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- multi-season memory
- hook convergence + `hasCombineLossApplied`

## Year-boundary and replay assertions

- Year-boundary: residue, contamination, resistance, carryover, REI/PHI, wear, debt, lot provenance/quality, wet holding, receivables, penalties and buyer standing persist across the crop-year rollover with no silent reset; the same buyer/disposal gate applies after rollover.
- Replay: deterministic ids (harvest lot ids, hauling `L-<order.id>-ELEV` receipts, completion flags such as `hasCombineLossApplied`) converge dual completion/Night hooks idempotently; the ledger posts once; NAV is durable via `computeNav` / `forcedLiquidationNav` / `scoreFarmRun`.

## Unverified items (explicitly NOT claimed)

- No runtime success is claimed for any chain; all verdicts rest on source-verified wiring, not execution.
- Fire-ignition callers, dedicated spill-release/containment state, and trailer/grain-path cleanout-record helpers marked MISSING were not verified and are recorded as findings, not behavior.
- Advisory projections, helper-only constants, and historical `prompt_results/` reports were not used as proof of current behavior.
