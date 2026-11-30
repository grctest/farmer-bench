# Findings and fixes — corn (`corn`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and a paired negative/positive regression.

## F-CORN-01 — Medium: published lodging-loss curve is not a live settlement path

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` is exported and documented as the lodging consequence, but a caller search finds no production invocation. The live lodged-stand loss is `src/farmbench/engine/yield.ts#lodgingStressFactor` through the agronomy-to-harvest settlement path (`lat.md/crops.md` confirms the split). An audit that reads the prompt's `lodgingLossFactor` anchor alone would credit a consequence that never mutates a lot. Evidence class: source-verified.

**Fix.** Either wire `lodgingLossFactor` into `src/farmbench/engine/crop-completion-harvest.ts` harvest-loss composition with the same single-writer stamp used for `combineLossFromSettings`, or deprecate the alias explicitly in the catalog/doc and route all observability to `lodgingStressFactor` so the two never disagree.

**Negative regression.** Create a lodged corn stand (lodging pct > 0) with a dry harvest; assert the realized lot quantity is reduced by the live `lodgingStressFactor` path and that calling `lodgingLossFactor` alone does not change persisted state.

**Positive regression.** On an unlodged stand (lodging pct = 0), assert both paths return 1 / no loss and no spurious dockage is posted.

## F-CORN-02 — Low: legacy water-stress helper is advisory-only

**Finding.** `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller; the live water-stress yield effect is `src/farmbench/engine/yield.ts#etDeficitYieldFactor` using `src/farmbench/engine/yield.ts#WATER_STRESS_KY`. The prompt lists `waterStressFactor` as a domain anchor, so treating it as a live multiplier would overstate drought consequence. Evidence class: source-verified.

**Fix.** Keep the helper but mark it advisory in the tool-facing crop guide (`get_crop_guide`) and route `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` as the single agent-facing drought readout; do not add it as a second yield multiplier.

**Negative regression.** Withhold irrigation through R1 and assert yield loss is produced by `etDeficitYieldFactor` and that `waterStressFactor` alone leaves state unchanged.

**Positive regression.** Irrigate on schedule and assert diagnostic loss is zero and no double-counted stress is applied.

## F-CORN-03 — Low: two planting-fitness curves coexist for corn

**Finding.** `src/farmbench/engine/crop-completion.ts` selects `calibratedPlantingYieldFactor` (corn window DOY 110–125, late tiers 0.005 then 0.015/day) whenever `calibratedPlantingCropForCrop('corn') !== null`, so the legacy `PLANTING_SLOPES.corn` optimum day 121 with 0.004/0.009 per day is not applied at settlement. Source-derived arithmetic is deterministic and not a defect, but published slopes and applied slopes diverge, which is agent friction. Evidence class: source-verified + committed-artifact.

**Fix.** Publish which curve is authoritative in `get_crop_guide` / `plantingWindowDeadlines` and have `outsideCatalogWindowWarning` quote the calibrated tiers, so the agent sees the same numbers settlement uses.

**Negative regression.** Plant corn at DOY 141 and assert the applied penalty follows the 0.015/day calibrated tier, not the legacy 0.009/day slope.

**Positive regression.** Plant at DOY 121 and assert penalty is zero under both curves.

## F-CORN-04 — Medium: economic viability is externally sourced and the reference year is unprofitable

**Finding.** The committed reference year (`docs/reference/scripted-year-baseline.json`) is unprofitable on seeds 1 (−23,045,970), 2 (−27,508,202) and 3 (−16,597,981) cents, and `lat.md/agent-readiness.md` records fixed-cost/yield calibration as an external-data gap. A source-only audit cannot turn a technically complete corn consequence chain into a profitable strategy. Evidence class: committed-artifact.

**Fix.** Supply calibrated fixed-cost and yield inputs from an authoritative economic source and regenerate the reference artifact; keep `scripts/check-reference-year.ts` verifying `profitable` flags bidirectionally rather than editing the flag directly.

**Negative regression.** Recompute profit from persisted score components under current calibration and assert the published `profitable:false` flags still hold; a hand-set `true` must fail the check.

**Positive regression.** After authoritative calibration is supplied, assert the flag flips only where recomputed profit clears the one-cent floor on all three seeds.

## Verified as current (not findings)

The following are live and should not be re-reported as gaps: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (completion handlers), `src/farmbench/engine/drying.ts#effectiveGradeForLot` (single sale-grade gate wired at spot/elevator/direct/Night outlets), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (caller price cannot mint cash, lot basis capped at graded quote), `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-completion-harvest.ts` soybean/corn legume-credit boundary, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. All magnitudes from `catalog/data/crops/corn.json` and `catalog/data/grain-handling.json` carry provisional/low-confidence provenance; they are reported as committed estimates, not calibrated truth.
