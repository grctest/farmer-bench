# Findings and fixes — corn (`corn`)

## F-CORN-01 — Medium: published lodging-loss curve is not a live settlement path

Finding: `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` is exported, but the only
non-test caller is a validity check (`src/farmbench/validity/metamorphic.ts`). The live lodged-stand
loss is `src/farmbench/engine/yield.ts#lodgingStressFactor` through the agronomy-to-harvest path
(`lat.md/crops.md` confirms the split). Reading the prompt anchor alone would credit a consequence
that never mutates a lot. Evidence class: source-verified.
Fix: wire `lodgingLossFactor` into harvest-loss composition with the single-writer stamp used for
`combineLossFromSettings`, or deprecate it and route observability to `lodgingStressFactor`.
Positive regression: unlodged stand shows no loss on either path and no spurious dockage.
Negative regression: lodged stand shows realized-lot reduction via the live path while the advisory
helper alone changes no persisted state.

## F-CORN-02 — Low: legacy water-stress helper is advisory-only

Finding: `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller (only public
re-exports); the live effect is `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over
`src/farmbench/engine/yield.ts#WATER_STRESS_KY`, surfaced by
`src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Evidence class: source-verified.
Fix: mark it advisory in the crop guide and keep `waterStressKyDiagnostics` the single drought readout.
Positive regression: irrigated schedule shows zero diagnostic loss and no double-counted stress.
Negative regression: R1 water withholding produces loss via the Ky path while the helper alone
changes no state.

## F-CORN-03 — Low: two planting-fitness curves coexist for corn

Finding: settlement uses `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`
(corn DOY 110–125, tiers 0.005 then 0.015/day) whenever
`src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop('corn')` is non-null, so legacy
`PLANTING_SLOPES.corn` slopes are not applied. Deterministic, but published vs applied numbers can
diverge — agent friction. Evidence class: source-verified + committed-artifact.
Fix: publish the authoritative curve in `plantingWindowDeadlines` and quote calibrated tiers in
`outsideCatalogWindowWarning`.
Positive regression: DOY-121 planting shows zero penalty on both curves.
Negative regression: DOY-141 planting follows the 0.015/day calibrated tier, not the legacy slope.

## F-CORN-04 — Medium: economic viability is externally sourced and the reference year is unprofitable

Finding: `docs/reference/scripted-year-baseline.json` is unprofitable on seeds 1–3 and fixed-cost/yield
calibration is an external-data gap; source alone cannot make the complete chain profitable.
Evidence class: committed-artifact.
Fix: supply authoritative fixed-cost/yield inputs, regenerate the reference, keep the bidirectional
profitable-flag check.
Positive regression: after calibration, flags flip only where recomputed profit clears one cent on all seeds.
Negative regression: hand-setting a flag without recomputation fails the check.

## Resolved since prior audit

No prior finding is resolved: F-CORN-01 through F-CORN-04 were re-verified against current source
(advisory-only callers, calibrated-curve selection, unprofitable reference) and all remain open as
re-stated above. Resolved 0, still open 4.

## Verified as current (not findings)

Live, not gaps: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`,
`src/farmbench/engine/drying.ts#effectiveGradeForLot` (single sale-grade gate),
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (caller price capped at graded quote),
`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`,
`src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`,
`src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`,
`src/farmbench/engine/yield.ts#continuousCornYieldFactor`,
`src/farmbench/engine/scoring.ts#scoreFarmRun`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
`src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Catalog magnitudes carry
`confidence: low` provenance — committed estimates, not calibrated truth.
