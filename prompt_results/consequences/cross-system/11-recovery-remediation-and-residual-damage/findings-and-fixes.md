# Findings and fixes — recovery, remediation, and residual damage

## Critical

None. No state corruption, harness crash, money mint, or core-loop blocker was established from current source.

## High

None. All required recovery, refusal, and once-only settlement seams have live callers.

## Medium

### F11-01 — Missed replant window leaves no explicit debit stamp

Finding: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` resumes or replants paused orders and `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` restores the stand, but the lost agronomic window persists only implicitly through season timing (`src/farmbench/engine/phenology.ts#gddForDay`, work-order windows). No persisted window-debit stamp records that this stand started late, so the economic scar is thinner than the physical one.

Fix: persist a late-start marker on the replanted stand (or document the implicit-timing invariant at `autoResumeDecision`) and add a regression asserting a late replant underperforms an on-time stand on the same seed with identical inputs.

- Positive regression: replant within the window recovers near-full yield with honest input cost.
- Negative regression: replant after the window closes restores the stand but the yield/settlement gap persists across replay and rollover.

### F11-02 — Per-recovery retry guards are structural, not symbolized

Finding: once-only recovery rests on job/order completion semantics (`src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`), the balanced ledger (`src/farmbench/engine/ledger.ts#assertLedgerBalanced`), and snapshot dedup (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`). No per-action duplicate-claim guard symbol exists for treatment, cleanup, drying, or disposal retries, so a future handler could double-apply without tripping a named check.

Fix: add an idempotency key or completed-state guard to each recovery completion path and a regression invoking each recovery twice, asserting the second call posts no cash and changes no state.

- Positive regression: first recovery posts bounded gain and exact cost once.
- Negative regression: duplicate invocation changes nothing and posts nothing.

## Low

### F11-03 — Storage efficacy helper has no independent settlement caller

Finding: `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor` folds residue and contamination into an efficacy multiplier consumed inside sprayer-hygiene calculations, but no sale or NAV path calls it directly; priced contamination flows through `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` (registry caller verified). The helper is advisory, not a second settlement truth, which is correct but undocumented.

Fix: document that `storageEfficacyFactor` is advisory and add a regression asserting sale pricing is invariant to its value given fixed `contaminationFactor` inputs.

- Positive regression: cleaning the right machine clears its debit and reprices correctly.
- Negative regression: varying only the advisory efficacy never changes a settled price.

## Verified as current (not findings)

- Treatment and withdrawal: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `#RESTRICTED_PRODUCTS`; `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `#lotConsumptionBlock`, `#apiarySaleBlocked`, `#clearApiaryResidueViolation`.
- Cleanup: `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `#disposeRinsate`, `#recordContamination`, `#contaminationFactor` (registry caller: `src/farmbench/tools/registry/sprayer-hygiene.ts`).
- Repair: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineSaleQuoteCents`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob` (registry caller: `src/farmbench/tools/registry/shop.ts`).
- Drying and regrade: `src/farmbench/engine/drying.ts#estimateDrying`, `#effectiveGradeForLot`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`; `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`.
- Replant and resume: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder`.
- Cull, removal, and disposal: `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/perennial-blocks.ts#removeBlock`, `#perennialBlockFactor`; `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`; `src/farmbench/engine/waste-system.ts#deadStockCompliance`, `#wasteDutyCostCents`.
- Residue NAV discipline: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` with `RESIDUE_NAV_PASS_CREDIT_CENTS`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`, `RESIDUE_NAV_BUCKET_CAP_CENTS`.
- Settlement core: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
