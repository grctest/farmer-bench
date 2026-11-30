# Findings and fixes

Ranked Critical, then High, Medium, Low.

## F-01 — High

- Finding: Sprayer/chemical fire consequence has no verified live caller. Wear/repair/cold paths exist, but no verified sprayer machine-fire ignition caller mutates asset/lot/worker/liability state.
- Fix (exact file/symbol): `src/farmbench/engine/machinery.ts` (add sprayer fire-ignition caller) + wire to work-order/scheduler failure path
- Positive regression: Serviced sprayer near ignition source stays safe with observation.
- Negative regression: Introduce fault on `sprayer_self_propelled`; assert asset/lot/worker/liability mutation + loss posting + NAV drop exactly once.

## F-02 — High

- Finding: Boom/mixing-loading spill containment and reporting-threshold chain is partial. `chargeWasteDuty`/`wasteInspectionOutcome` and `disposeRinsate` cover rinsate/waste, but no verified sprayer boom-spill release with containment/cleanup/threshold is persisted.
- Fix (exact file/symbol): `src/farmbench/engine/sprayer-hygiene.ts` (add boom-spill record + containment state) or `src/farmbench/engine/waste-system.ts` threshold wiring
- Positive regression: Legal rinsate disposal posts fee with no residual liability.
- Negative regression: Spill boom load mid-field; assert spill state + cleanup fee + violation + soil/water spread.

## F-03 — Medium

- Finding: Duplicate clean/rinsate idempotency relies on caller-level once-only records; no dedicated duplicate-rinsate guard helper was verified, so double-clean/duplicate-record behavior is a friction point.
- Fix (exact file/symbol): `src/farmbench/engine/sprayer-hygiene.ts` (add rinsate-record idempotency guard)
- Positive regression: Single clean posts one fee.
- Negative regression: Submit duplicate `manage_sprayer` rinsate record; assert second call fails safely or is idempotent with one ledger posting.

## F-04 — Medium

- Finding: Residue-specific buyer REFUSAL code path not verified; residue flows through grade/dockage (`settledLotPriceCents`, `effectiveGradeForLot`) rather than a dedicated refusal gate, leaving severe-residue refusal weaker than harvest mismatch gates.
- Fix (exact file/symbol): `src/farmbench/engine/market-sale-paths.ts` (add residue refusal code or document dockage-only intent)
- Positive regression: Clean lot sells at full grade.
- Negative regression: Heavily contaminated lot to every outlet; assert refusal-or-max-dockage uniformly with no weaker-outlet premium.

## F-05 — Low

- Finding: Per-field/per-machine residue scoping is implemented via `registerSprayer` + `recordSprayResidue`, but cross-machine erase prevention rests on convention; an explicit regression pinning per-machine isolation is missing.
- Fix (exact file/symbol): `lat.md/` spec note + negative test pinning `cleanSprayer(machineA)` preserves contamination of machineB
- Positive regression: Clean A improves A only.
- Negative regression: Clean A; assert B contamination unchanged.

## Verified as current (not findings)

- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` dispatches through `sprayLegalContextWithBuffer` label/buffer gate into `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`.
- Per-machine/field hygiene register (`registerSprayer`, `recordSprayResidue`, `recordContamination`, `contaminationFactor`, `cleanSprayer`, `disposeRinsate`, `notifyPollinators`) is wired to public `manage_sprayer` entries (`src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`).
- Calibration overapply/fuel consequences (`UNCALIBRATED_SPRAY_OVERAPPLY_PCT`, `sprayerOverapplyPct`, `sprayerAppliedRateErrorPct`, `calibrationFuelUpliftPct`) are read at application via `applyCalibrationConsequences`.
- Freeze path (`sprayerWaterFreezeRisk`, `machineColdExposureLossPct`, `drainSprayerForLayUp`, `laidUp`) and repair/value path (`repairMachine`, `machineSaleQuoteCents`, `auctionSettlement`) verified present with live callers.
