# Verification — recovery, remediation and residual damage

Static, source-derived verification on 2026-12-28 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree.

## Explicit non-re-probed statement

- **No runtime probe was executed.** No fixed-seed public-dispatcher probe was authorized for this pass, and no test, lint, typecheck, `lat check`, full check, live provider or run was started.
- Every claim classified `runtime-probed` in this report would come from such a probe; there are none. All quantitative statements are catalog constants or deterministic formulas read from source.
- Seeds 2 and 3, the 730-day horizon and `realism_v1` were not executed; the same deterministic paths were audited by source reading.

## Source anchor verification

| Symbol | File | Present | Live consumer / caller | Evidence |
|---|---|---|---|---|
| `recordTreatment` | `engine/livestock-health.ts` | yes | `registry-livestock-husbandry.ts#treatLivestock`, `registry-livestock-parasites.ts` drench | source-verified |
| `drenchEfficacy` | `engine/livestock-husbandry.ts` | yes | `registry-livestock-parasites.ts`, `engine/herd-work.ts#runDrenchDecision` | source-verified |
| `checkLivestockSaleAllowed` | `engine/livestock-health.ts` | yes | `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-followups.ts`, `animal-care.ts`, `foundation.ts`, `w3-read-tools.ts` | source-verified |
| `herdWithdrawalActive` | `engine/food-safety.ts` | yes | `w3-read-tools.ts#get_food_safety_status`, `observability.ts` | source-verified |
| `cleanSprayer` | `engine/sprayer-hygiene.ts` | yes | `registry/sprayer-hygiene.ts` `manage_sprayer` action `clean` | source-verified |
| `disposeRinsate` | `engine/sprayer-hygiene.ts` | yes | `registry/sprayer-hygiene.ts` action `rinsate` | source-verified |
| `recordContamination` | `engine/sprayer-hygiene.ts` | yes | `engine/crop-operations.ts#applySprayWorkOrder` via `uncleanOverride` | source-verified |
| `contaminationFactor` | `engine/sprayer-hygiene.ts` | yes | `registry/sprayer-hygiene.ts` status, `sprayEfficacyMultiplier`, `sprayResidueRefusal` (no outlet caller) | source-verified |
| `clearApiaryResidueViolation` | `engine/food-safety.ts` | yes | `registry/food-safety-residue-lab.ts` `clear_honey_residue` | source-verified |
| `repairMachine` | `engine/machinery.ts` | yes | `registry/machinery-repair.ts`, `engine/shop.ts#completeRepairJob` | source-verified |
| `repairQuoteCents` | `engine/machinery.ts` | yes | `dealerRepairQuoteCents`, `machineRepairQuote`, `shop.ts#openRepairJob` | source-verified |
| `repairPartsDelayDays` | `engine/machinery.ts` | yes | `repairDowntimeDays` | source-verified |
| `repairDowntimeDays` | `engine/machinery.ts` | yes | `machineRepairQuote`, `shop.ts#openRepairJob` | source-verified |
| `repairValueGainCents` | `engine/machinery.ts` | yes | `repairNetNavCents`, `machineRepairQuote` | source-verified |
| `repairNetNavCents` | `engine/machinery.ts` | yes | `machineRepairQuote` (repair_machine data) | source-verified |
| `machineSaleQuoteCents` | `engine/machinery.ts` | yes | `registry/machinery.ts#sell_machine`, `machinery-auction.ts`, `get_machinery_status` | source-verified |
| `openRepairJob` / `completeRepairJob` | `engine/shop.ts` | yes | `registry/shop.ts#manage_shop` actions `open` / `complete` | source-verified |
| `estimateDrying` | `engine/drying.ts` | yes | `engine/drying.ts#dryGrainLot`, `registry/storage.ts#estimateStorage` | source-verified |
| `effectiveGradeForLot` | `engine/drying.ts` | yes | `registry/markets.ts`, `registry/logistics.ts`, `registry/market-channels.ts`, `engine/markets.ts` | source-verified |
| `estimateFieldHarvestMoisturePct` | `engine/harvest-moisture.ts` | yes | internal `estimateCalibratedHarvestMoisturePct`, then `crop-completion.ts`, `quotes.ts`, `w3-read-tools.ts` | source-verified |
| `gradeDiscountFromPriceCents` | `engine/market-sale-paths.ts` | yes | `registry/logistics.ts` elevator ticket (line 2027) | source-verified |
| `settledLotPriceCents` | `engine/market-sale-paths.ts` | yes | `sell_spot`, `sell_direct`, `settle_elevator`, `sell_product`, `sell_bulk_lot`, `markets.ts` | source-verified |
| `applyFieldOperationCompletion` | `engine/crop-operations.ts` | yes | `engine/scheduler/index.ts`, `custom-job-market.ts`, `coop-system.ts`, `hire-contractor.ts` | source-verified |
| `autoResumeDecision` | `engine/scheduler/carry-over.ts` | yes | `registry/scheduler.ts` (`activate_work_order`, `resume_work_order`, night resume plan) | source-verified |
| `cancelParityKindForOrder` | `engine/scheduler/carry-over.ts` | yes | `autoResumeDecision` | source-verified |
| `advanceWorkOrder` / `completeWorkOrder` | `engine/scheduler/work-orders.ts` | yes | `registry/scheduler.ts`, `engine/herd-work.ts`, `scheduler/index.ts` | source-verified |
| `removeHeadAndValue` | `engine/livestock-value.ts` | yes | live sale, cull, processing, depopulate, mortality, auction paths | source-verified |
| `removeBlock` | `engine/perennial-blocks.ts` | yes | `registry/perennial-blocks.ts#remove_perennial_block` | source-verified |
| `perennialBlockFactor` | `engine/perennial-blocks.ts` | yes | `perennial-blocks.ts`, `engine/agronomy.ts` | source-verified |
| `chooseDisposalMethod` | `engine/predation.ts` | yes | `registry/predation.ts#manage_predation` action `dispose` | source-verified |
| `DISPOSAL_METHODS` | `engine/predation.ts` | yes | `chooseDisposalMethod`, `registry/predation.ts` | source-verified |
| `deadStockCompliance` | `engine/waste-system.ts` | yes | `engine/livestock-husbandry.ts` disposal/dead-stock gates | source-verified |
| `wasteDutyCostCents` | `engine/waste-system.ts` | yes | `chargeWasteDuty`, `registry/operations.ts`, waste Night | source-verified |
| `chargeWasteDuty` | `engine/waste-system.ts` | yes | `registry/operations.ts`, waste Night inspection | source-verified |
| `environmentalQualityBreakdown` | `engine/scoring.ts` | yes | `scoring.ts` (`computeNav` path), `observe-views.ts`, `registry/observe.ts` | source-verified |
| `RESIDUE_NAV_PASS_CREDIT_CENTS` / `FAIL_WRITE_DOWN` / `BUCKET_CAP` | `engine/scoring.ts` | yes | `environmentalQualityBreakdown`, `observe-views.ts` | source-verified |
| `applyReputationTermsToSettlement` | `engine/elevator.ts` | yes | advisory `elevatorSettlementWithReputation` only; live path uses `reputationPriceMultiplier` | source-verified |
| `postLedgerEntry` / `assertLedgerBalanced` | `engine/ledger.ts` | yes | every mutating handler path | source-verified |
| `customWorkCompletionKey` / `isCustomWorkSettled` | `engine/finance.ts` | yes | `recordCustomWorkSale`, `registry/finance.ts` | source-verified |
| `preventedPlantingPaidKey` | `engine/insurance-engine.ts` | yes | `settleDuePreventedPlanting` | source-verified |
| `stateHash` | `engine/facade.ts` | yes | snapshots, dispatcher, runner | source-verified |
| `buildObservation` | `engine/observe.ts` | yes | provider loop, observation tools | source-verified |
| `noticeEnablingTool` / `namedDeadlines` | `engine/observe-alerts.ts` | yes | observation assembly | source-verified |
| `validateToolArgs` / `callerAttestationIgnoredArgs` | `runner/tool-validation.ts` | yes | `invokeToolDispatch` | source-verified |
| `assertStateInvariants` | `engine/state/invariants.ts` | yes | `dispatcher.ts`, `run-store.ts`, `snapshot-storage.ts`, `tick.ts` | source-verified |
| `writeSnapshotImpl` | `persistence/snapshot-storage.ts` | yes | `run-store.ts` (3 call sites) | source-verified |
| `sprayResidueRefusal` | `engine/sprayer-hygiene.ts` | yes | **no production caller** (only declaration) | source-verified |

## Public-tool reachability checks

| Recovery | Public tool (phase) | Availability predicate | Handler -> engine |
|---|---|---|---|
| Treatment | `manage_livestock` `treat` (M/A/E), `manage_livestock` `drench` (M/A/E), `husbandry_task` (M/A/E) | `state.livestock.length > 0`, prerequisite `livestock` | `manageLivestock` -> `treatLivestock` -> `recordTreatment`; drench -> `drenchEfficacy` |
| Cleanup | `manage_sprayer` (M/A/E), `spray_field` work order, `contain_spill` (operations) | always for manage_sprayer; work order via scheduler | `cleanSprayer`, `disposeRinsate`, `recordContamination` |
| Repair | `repair_machine` (M/A/E), `manage_shop` (M/A/E), `sell_machine` (M/A/E) | machine must exist; shop needs bay capacity/parts | `repairMachine` / `openRepairJob` / `completeRepairJob` / `machineSaleQuoteCents` |
| Drying | `manage_storage` `dry`/`dry_batch` (M/A/E), `store_grain` (M/A/E), `settle_elevator` (M/A/E), `sell_spot` (E) | lot exists, bushel unit, dryer serviced, fuel/cash | `estimateDrying`, `dryGrainLot`, `effectiveGradeForLot`, `settledLotPriceCents` |
| Replant/resume | `plant_field` (`*`), `terminate_crop` (M/A/E), `activate_work_order` (M/A/E), `resume_work_order` (M/A/E) | field exists, crop window, seed; order paused | `createPlantingWorkOrder`, `applyPlantCompletion`, `autoResumeDecision`, `advanceWorkOrder`/`completeWorkOrder` |
| Cull/replace | `cull_livestock` (M/A/E), `manage_livestock` `sell`/`depopulate`, `remove_perennial_block` (M/A/E) | herd/block exists | `removeHeadAndValue`, `removeBlock`, `perennialBlockFactor` |
| Disposal | `manage_predation` `dispose` (M/A/E), `euthanize_livestock` (M/A/E), `collect_waste` | predation seam / herd / waste state | `chooseDisposalMethod`, `chargeWasteDuty`, `deadStockCompliance` |
| Residual NAV | `get_nav_breakdown` (`*`), `run_residue_test` (M/A/E), `cancel_residue_test` (M/A/E), `dispose_residue_failed_lot` (M/A/E) | lot residue-tested product | `environmentalQualityBreakdown`, `withResidueRetestResult`, `refusedLotDisposal` |
| Settlement | `sell_spot` (E), `settle_elevator` (M/A/E), `close_period` (M/A/E), `advance_one_day` | tool availability per registry | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `buildSettlementTicket` |

## Documentation-to-source discrepancy checks

| Doc claim | Source truth | Verdict |
|---|---|---|
| `lat.md/compliance-trade.md`: severe spray residue refuses every outlet with `RESIDUE_REFUSAL` via `sprayResidueRefusal` | `sprayResidueRefusal` exported but no production caller; no outlet reads `contaminationFactor` | **Gap (F1)** |
| `lat.md/finance.md`: `applyReputationTermsToSettlement` applies reputation once per ticket guarded by `reputationAlreadyApplied` | Guard lives in `applyReputationTermsToSettlement`/`elevatorSettlementWithReputation`, but the live settlement path uses `reputationPriceMultiplier` in `settledLotPriceCents`. No double application; the named symbol is advisory | **Advisory only (F5)** |
| `lat.md/scoring.md`: residue NAV +100 / −500 capped 10,000 | Matches `environmentalQualityBreakdown` exactly | matched |
| `lat.md/crop-operations.md`: `effectiveGradeForLot` and `settledLotPriceCents` price persisted state; drying conserves dry matter | Matches `dryGrainLot`/`effectiveGradeForLot`/`settledLotPriceCents` | matched |
| `lat.md/livestock.md`: `checkLivestockSaleAllowed` blocks on longest outstanding course; per-animal scope supported | Matches `checkLivestockSaleAllowed` and `saleGateForHerd` | matched |

## Replay and year-boundary assertions (source-derived)

1. **Ledger once-only:** `postLedgerEntry` checks `postings.some(onceKey)` before validating/posting; `postOnceKeyedLedgerEntry` returns `{posted:false}` when the key exists. Duplicate repair, drying, rinsate, cleanup, fine, custom-work and prevented-planting claims are idempotent.
2. **State invariants:** `assertStateInvariants` runs after every dispatcher mutation (dispatcher line ~1660) and on snapshot restore/write; `assertLedgerBalanced` runs inside `postLedgerEntry`.
3. **Custom work / prevented planting:** `isCustomWorkSettled` reads persisted `programsState.funds[customWorkCompletionKey]`; `settleDuePreventedPlanting` skips a paid claim and drops it with a `PREVENTED_PLANTING_DUPLICATE` notice; no second indemnity posts.
4. **Year boundary:** `advancePhase` only increments `yearIndex`/resets `day`; it performs no clearing of `treatments`, `residueTestResult`, `grade`, `fieldHistory`, machine condition/engine hours or perennial `yieldHistory`. Cross-year countdowns use absolute ticks/ordinals in `herdWithdrawalActive`, `pausedDays`, `isPeakRepairSeason` and deadline helpers.
5. **Canonical identity:** `facade.ts#stateHash` is canonical hashing of state; `snapshot-storage.ts#writeSnapshotImpl` reuses the existing snapshot for same `(tick, state_hash)`; a refused call leaves the hash unchanged.
6. **Observation parity:** `buildObservation` and `environmentalQualityBreakdown` read the same persisted seams (`state.inventory[].residueTestResult`, `state.extendedSystems.sprayerHygiene`, `state.machinery.machines[].condition`).

## Summary

- Anchors checked: 49 (all present).
- Anchors with zero production callers: 1 — `sprayResidueRefusal` (F1).
- Advisory-only anchors named by the prompt: 2 — `sprayResidueRefusal`, `applyReputationTermsToSettlement` (F1, F5).
- Runtime probes: 0.
- Tests, lint, typecheck, `lat check`: not run.
