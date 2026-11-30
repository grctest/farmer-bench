# Findings and fixes — weeding and stone removal

## Critical

None. No state corruption, harness crash, money mint or core-loop blocker was traced in the covered seams.

## High

None. Prior High finding F-13-01 (implement spill) is resolved by the implemented spill seam.

## Medium

### F-13-11 — Resistance accrual and cross-field uplift lack traced callers

Severity: Medium.
Finding: `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` (0.06),
`src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass` and
`src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift` exist with bounded accrual semantics,
but no caller in crop operations, scheduler work orders or Night code was traced to them in this source-only pass.
Likewise no shared-equipment/adjacency carrier reaches neighboring fields; the only live spread is per-field
`src/farmbench/engine/crop-quality.ts#rotationWeedPressure`. Helper-only seams until wired.
Fix: consume `resistanceStampAfterPass` in the weed-pass completion path
(`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`), persist the stamp on the field, apply
`crossFieldResistanceUplift` to adjacent/shared-equipment fields, and consume both in
`src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter`; or narrow the prompt expectation.
Positive regression: repeated same-mode passes → resistance debit posts and efficacy falls, bounded.
Negative regression: rotated control modes → no accrual, full efficacy, replay posts once.

## Low

### F-13-12 — Weaker-outlet parity for downgraded lots is untraced

Severity: Low.
Finding: stone bruise dockage and weed-grade truth reach harvest grading and implement resale through traced callers
(`stoneBruiseDockagePct`, `stoneQualityFactor`, `resaleValueAtCondition`, `auctionSettlement`), but parity of the
same gate at donation, feed diversion, custom processing or collateral outlets was not traced in this pass.
Fix: consume the same stone/weed grade truth in each weaker-outlet path or document the lawful fallback with exact
callers.
Positive regression: route downgraded lot to donation/feed → same gate applies, no premium.
Negative regression: route clean lot to any outlet → full value, single settlement.

## Resolved since prior audit

- F-13-01 (implement spill, was High): RESOLVED — `src/farmbench/engine/machinery.ts#recordMachineSpill`,
  `src/farmbench/engine/machinery.ts#cleanMachineSpill` and Night caller
  `src/farmbench/engine/machinery-system.ts#settleMachineSpills` implement the spill, containment quote, cleanup
  cost, idempotency and history-preservation seam.
- F-13-02 (implement fire, was Medium): RESOLVED — `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`,
  `src/farmbench/engine/machinery.ts#applyMachineFireDamage`,
  `src/farmbench/engine/machinery-system.ts#settleMachineFireLoss` and
  `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` implement ignition, damage, loss and
  once-per-fire cleanup with refusal path.
- F-13-03 (hopper/residue cleaning, was Medium): RESOLVED —
  `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`,
  `#IMPLEMENT_FOULING_REFUSAL_PCT`, `#implementCleaningGate` and `#cleanImplementToolEntry` implement fouling,
  refusal, priced cleaning, idempotency and history preservation.
- F-13-04 (resistance, was Medium): NARROWED — accrual and cross-field helpers now exist (see F-13-11); only the
  caller wiring remains open.
- F-13-05 (anchor drift, was Low): RESOLVED — the updated prompt cites the live seams
  (`tillagePolicySettlement`, `compactionUplift`); both resolve.

## Verified as current (not findings)

- Catalog ids, mounts, widths, rates, prices (`equipment.json#stone_picker`, `#mechanical_weeder`, `#row_hoe`).
- `stone_pick`/`weed` scheduling with `mechanicalSeedbankAfter`, `weedPassTimingOutcome`, `weedToolForOrder`,
  `weedToolDecision`, `weedSeedBankEntryAfterControl`, `weedSeedBaseReturn`, `weedStageFromSeedbank`.
- Nightly and projected seedbank advance, rotation pressure, weed alerts, treatment charges (`#advanceWeedSeedbank`,
  `#projectWeedSeedbank`, `#rotationWeedPressure`, `#weedManagementAlerts`, `#weedSpeciesTreatmentChargeCents`).
- Calibration kinds, intervals, overdue (`#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`).
- Wear, weather multiplier, breakdown hazard, grounding at 40, work rate, service hours, cold-start/freeze risk,
  repair quote/downtime, lay-up and cover gating (`#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`,
  `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor`, `#machineFuelBurnL`,
  `#machineHoursUntilService`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#repairMachine`,
  `#repairQuoteCents`, `#repairDowntimeDays`, `#layUpCoverActive`, `#runScheduledMaintenance`, `#applyMachineLayUp`).
- Stone damage, bruise dockage/risk, quality factor, ceiling, sensitivity (`#stoneDamageProbability`,
  `#stoneBruiseRiskPct`, `#stoneBruiseDockagePct`, `#stoneQualityFactor`, `#stoneCeilingByCrop`,
  `#STONE_CEILING_BY_CROP`, `#STONE_SENSITIVE_CROPS`, `#isStoneSensitiveCrop`, `#stoneDockageSensitivityForCrop`,
  `#initialStoneLoadForTexture`, `#compactionUplift`).
- Repair/resale/auction/ledger/NAV/invariant chain (`#repairMachine`, `#resaleValueAtCondition`,
  `#auctionSettlement`, `#postLedgerEntry`, `#computeNav`, `#scoreFarmRun`, `#assertStateInvariants`).
