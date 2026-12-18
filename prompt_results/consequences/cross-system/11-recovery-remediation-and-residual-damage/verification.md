# Verification - recovery, remediation and residual damage

## Run identity

Seed `1`, `realism_v1`, canonical `standard` opening, observability `full`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for year-boundary and residual claims). Livestock detail: the audit prompt default is `herd`; current source forces `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`), recorded rather than changed.

## Evidence contract read

- All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`.
- Prior reports in this folder were read **after** the source work and are used only as historical leads.

## Source-derived checks performed

These are the files and symbols actually read in `src/farmbench/**` this session. No check was executed.

### Treatment, health, sale gate

- `src/farmbench/engine/livestock-health.ts` - `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `deriveClinicalSick`, `clinicalRecoveryComplete`, `isClinicallySick`, `CLINICAL_SICK_CODE`.
- `src/farmbench/engine/livestock-sale-gate.ts` - `livestockSaleGate` order (clinical, standstill, quarantine, material vector, control zone, withdrawal, deadstock, certificate, maturity), `postEvasionFine`, `livestockResidueTest`, `livestockLotWithdrawalBlock`, `procedureAdjustedSaleCents`.
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`.
- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (14-day course, natural clear).
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` clinical-sick patch.
- `src/farmbench/engine/livestock-husbandry.ts` - `TREATMENT_PRODUCT_RULES`, `RESTRICTED_PRODUCTS`, `assessTreatmentPrecision`, `drenchEfficacy`, `vetScriptFor`, `arrivalStandstill`.
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`.
- `src/farmbench/tools/livestock/registry-livestock-parasites.ts` drench action.

### Cleanup and residue

- `src/farmbench/engine/sprayer-hygiene.ts` - `recordSprayResidue`, `changeoverReason`, `recordContamination`, `contaminationFactor`, `sprayResidueRefusal`, `cleanSprayer`, `drainSprayerForLayUp`, `disposeRinsate`, `storageEfficacyFactor`, `sprayEfficacyMultiplier`.
- `src/farmbench/tools/registry/sprayer-hygiene.ts` - `manage_sprayer` entry.
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` contamination/residue write.

### Repair and shop

- `src/farmbench/engine/machinery.ts` - `repairMachine`, `fullConditionValueCents`, `resaleValueAtCondition`, `withRecomputedResale`, `realisticResaleValueCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairValueGainCents`, `repairNetNavCents`, `machineRepairQuote`, `pausedWorkOrderIdsForMachine`, `machineSaleQuoteCents`.
- `src/farmbench/tools/registry/machinery-repair.ts` - `repair_machine`, `repair_structure`.
- `src/farmbench/engine/shop.ts` - `openRepairJob`, `completeRepairJob`, `maintenanceDue`.
- `src/farmbench/engine/machinery-system.ts` - repair completion/resume pass.

### Drying and grading

- `src/farmbench/engine/drying.ts` - `safeStorageMoisture`, `clearWetClockIfDry`, `estimateDrying`, `dryGrainLot`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `recordFinishedDryingBatch`, `assertDryingBatchState`.
- `src/farmbench/tools/registry/storage.ts#dryBatch` (once keys for fee and fuel, partial pass, destination gate).
- `src/farmbench/engine/market-sale-paths.ts` - `GRADE_DISCOUNTS`, `gradeDiscountFromPriceCents`, `qualityAdjustedPriceCents`, `settledLotPriceCents`.
- `src/farmbench/engine/grade-discounts.ts` (via table identity).

### Replant, carry-over, blocks, head removal

- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (planting fitness at completion day).
- `src/farmbench/engine/scheduler/carry-over.ts` - `autoResumeDecision`, `cancelParityKindForOrder`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_AUTO_CANCEL_DAYS`.
- `src/farmbench/engine/perennial-blocks.ts` - `establishBlock` (same-year guard), `removeBlock`, `perennialBlockFactor` (0.6..1.2 clamp), `perennialQualityFactorForField`.
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps`.

### Disposal and waste

- `src/farmbench/engine/predation.ts` - `DISPOSAL_METHODS`, `chooseDisposalMethod`, `uncollectedCarcassCount`.
- `src/farmbench/engine/care.ts#pairedDisposalClear` (one disposal per later death).
- `src/farmbench/engine/waste-system.ts` - `wasteDutyCostCents`, `chargeWasteDuty`, `deadStockDeadlineHours`, `deadStockCompliance`, Night inspection once keys.
- `src/farmbench/tools/registry/operations.ts` - `collect_waste`, `record_spill`, `contain_spill`.

### Residual NAV and settlement core

- `src/farmbench/engine/scoring.ts` - `RESIDUE_NAV_PASS_CREDIT_CENTS` 100, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS` 500, `RESIDUE_NAV_BUCKET_CAP_CENTS` 10,000, `environmentalQualityBreakdown`, `computeNav`, `FORCED_LIQUIDATION_HAIRCUTS` (`environmentalQuality: 0`), `assembleNav`.
- `src/farmbench/engine/ledger.ts` - `postLedgerEntry`, `hasLedgerOnceKey`, `postOnceKeyedLedgerEntry`, `repairLedgerOnceKey`, `isRepairSettled`, `postCappedLiabilityOnce`, `assertLedgerBalanced`, `accountBalanceCents`.
- `src/farmbench/engine/facade.ts` - `stateHash`, `snapshot`, `navSnapshot`.
- `src/farmbench/persistence/snapshot-storage.ts` - `writeSnapshotImpl` (dedupe on run/tick/hash), `parseSnapshotRow` (recompute + invariants).
- `src/farmbench/engine/finance.ts` - `customWorkCompletionKey`, `isCustomWorkSettled`, `recordCustomWorkSale`.
- `src/farmbench/engine/insurance-engine.ts` - `preventedPlantingPaidKey`, `#preventedPlantingClaimKey`, `#preventedPlantingAcresKey`, `#preventedPlantingCumulativeKey`, `#preventedPlantingPolicyAcresKey`, `#preventedPlantingAcresBlock`, `settleDuePreventedPlanting`.
- `src/farmbench/engine/elevator.ts` - `applyReputationTermsToSettlement`, `elevatorSettlementWithReputation` (refuses double application).
- `src/farmbench/tools/registry/logistics.ts` `settle_elevator` (ticket vs posted cash reconciliation, `SETTLEMENT_RECONCILIATION_FAILED`).

### Registry, validation, persistence

- `src/farmbench/tools/registry.ts` - `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `LIVESTOCK_ONLY_TOOLS`, `exportToolSchemas`/`toolsForPhase`.
- `src/farmbench/runner/tool-validation.ts` - `validateToolArgs`, `unsupportedToolArgs`, `CALLER_ATTESTATION_ARG_KEYS`, `callerAttestationIgnoredArgs`, `ECHOED_SOURCE_ARG_KEYS`, `ignoredArgPolicyReport`.
- `src/farmbench/runner/dispatcher.ts` - `invokeTool`, `invokeToolCore`, `idempotencyKey`.
- `src/farmbench/tools/input-schema-fallbacks.ts` - `AUDITED_TOOL_ARG_KEYS` entries for `clear_honey_residue`.
- `src/farmbench/tools/registry/food-safety-residue-lab.ts` - `runResidueTest`, `cancelResidueTest`, `clearHoneyResidue`.
- `src/farmbench/engine/food-safety.ts` - `RESIDUE_TESTED_PRODUCTS`, `herdWithdrawalActive`, `matchingWithdrawalActive`, `lotWithdrawalClock`, `residueTestOutcome`, `residueTestAcrossLots`, `withPersistedResidueResults`, `lotHoldActive`, `honeyLotHoldUntilTick`, `apiarySaleBlocked`, `honeyResidueViolationActive`, `clearApiaryResidueViolation`, `lotGradeHoldQuarantineBlock`, `disposeRefusedLot`, `refusedLotDisposal`, `lotDisposalCostCents`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `disposeContaminatedEggs`.
- `src/farmbench/engine/value-added-processing.ts` - `processValueAddedBatch`, `finishedGoodSaleGate`.
- `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale` (`sell_direct` fallback).

## Authorized probe evidence

None. No probe was authorized for this audit, so no dispatcher call, state hash or probe digest is recorded. There are no `runtime-probed` claims in any deliverable.

## Replay and year-boundary assertions

Derived from source, not executed:

1. `advancePhase` (`src/farmbench/engine/clock.ts#advancePhase`) rolls day 365 into `yearIndex + 1, day 1` and returns only a clock; no residual state is cleared at rollover.
2. Withdrawal, lot holds and treatment clocks are absolute ticks (`withdrawalTicksRemaining`, `lotHoldActive`), so they read the same before and after rollover.
3. Grade, `residueTestResult`, heat-damage stamps, machine hours/condition, perennial yield history and funds markers are persisted fields read by the same functions in the new year (`effectiveGradeForLot`, `lotConsumptionBlock`, `environmentalQualityBreakdown`, `realisticResaleValueCents`, `perennialBlockFactor`, `hasLedgerOnceKey`).
4. Replay identity: `stateHash = canonicalHash(state)` (uncached) and `writeSnapshotImpl` dedupes on `(run_id, tick, state_hash)`; `parseSnapshotRow` recomputes the digest and runs `assertStateInvariants` on read. A replayed recovery cannot post a second ledger row where a once key exists (`assertLedgerBalanced` also rejects duplicate once keys).
5. Recovery once keys checked: repair (`repairLedgerOnceKey`), drying fee and fuel (`dryerBatchFeeOnceKey`, `dryerBatchOnceKey`), custom work (`customWorkCompletionKey`), prevented planting (`preventedPlantingPaidKey`), refused-lot disposal (`refused-lot-disposal:<lot>`), waste night duties (`wasteChargeOnceKey`).
6. Repeated-call sinks without a once key: `collect_waste` (L-04) and `cleanSprayer` (L-05). These are not replay double-posts (the dispatcher idempotency map covers identical calls in a session) but repeated invocations that charge again.

## Explicit non-re-probed statements

- No tests were run (`bun test` included).
- No lint, typecheck, `lat check`, full check, golden/reference regeneration or benchmark script was run.
- No live model provider was called.
- No dispatcher probe was recorded; runtime was not re-probed.
- Every verdict is source-verified or committed-artifact/historical; seeded draw values, exact hashes and exact cent totals are not claimed from execution.
- The `web-client.md` and `operator-dashboard.md` pages were read; they hold no engine settlement authority and no finding is based on them.
