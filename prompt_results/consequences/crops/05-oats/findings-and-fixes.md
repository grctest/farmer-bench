# Findings and fixes — oats (`oats`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and a paired negative/positive regression.

## F-OATS-01 — Medium: published lodging-loss curve is not a live settlement path

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` is exported but has no production invocation for oats. The live lodged-stand loss is `src/farmbench/engine/yield.ts#lodgingStressFactor` through the agronomy-to-harvest settlement path. An audit that reads the prompt's `lodgingLossFactor` anchor alone would credit a consequence that never mutates a lot. Evidence class: source-verified.

**Fix.** Either wire `lodgingLossFactor` into the harvest-loss composition with the same single-writer stamp used for `combineLossFromSettings`, or deprecate the alias explicitly and route all observability to `lodgingStressFactor` so the two never disagree.

**Negative regression.** Create a lodged oats stand (lodging pct > 0) with a dry harvest; assert the realized lot is reduced by the live `lodgingStressFactor` path and that calling `lodgingLossFactor` alone changes no persisted state.

**Positive regression.** On an unlodged stand (lodging pct = 0), assert both paths return 1 / no loss and no spurious dockage is posted.

## F-OATS-02 — Medium: legacy water-stress helper is advisory-only

**Finding.** `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller; the live boot-stage drought effect is `src/farmbench/engine/yield.ts#etDeficitYieldFactor` using `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (small-grain `boot_anthesis` band), surfaced via `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Treating the prompt's `waterStressFactor` anchor as a live multiplier would double-count or misattribute drought consequence. Evidence class: source-verified.

**Fix.** Keep the helper but mark it advisory in the tool-facing crop guide and route `waterStressKyDiagnostics` as the single agent-facing drought readout; do not add it as a second yield multiplier.

**Negative regression.** Withhold water at boot and assert loss is produced by `etDeficitYieldFactor` while `waterStressFactor` alone leaves state unchanged.

**Positive regression.** Irrigate on schedule and assert diagnostic loss is zero and no double-counted stress is applied.

## F-OATS-03 — Low: bushel-weight routing must stay oats-pinned at every call site

**Finding.** The 32 lb/bu basis is correct in committed artifacts (`grain-handling.json` oats profile; `SEED_BUSHEL_CROP` maps `oats → oats`; `seedPopulationForCrop` bridges 2.5 bu/ac to seed count), but a future call site could silently substitute a 56/60 lb/bu default. No live mis-routing was found in current source — this is a guardrail gap, not a live defect. Evidence class: source-verified + committed-artifact.

**Fix.** Add a catalog-assertion test pinning oats seed debit, lot test weight, and settlement basis to 32 lb/bu at plant, replant, harvest, and sale; fail on any default substitution.

**Negative regression.** Debit 2.5 bu/ac of oats seed and assert the seed-count bridge uses 32 lb/bu, not 56/60.

**Positive regression.** Settle a sound oats lot and assert the ticket uses the oats profile (gate 13%, 400¢/bu reference), not corn's 56 lb/bu profile.

## F-OATS-04 — Low: economic viability is externally sourced

**Finding.** No committed profitable oats reference was found, and fixed-cost/yield calibration is externally sourced. A source-only audit cannot turn a technically complete oats chain into a profitable strategy. Evidence class: committed-artifact.

**Fix.** Supply calibrated fixed-cost and yield inputs from an authoritative economic source and commit a reference artifact; keep the profitability flag derived from recomputed score components.

**Negative regression.** Recompute profit from persisted score components and assert the published flags still hold; a hand-set `true` must fail the check.

**Positive regression.** After authoritative calibration is supplied, assert the flag flips only where recomputed profit clears the one-cent floor on all three seeds.

## Verified as current (not findings)

Live and not to be re-reported as gaps: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` + `#SEED_BUSHEL_CROP` (oats→oats), `src/farmbench/engine/harvest.ts#harvestToInventory` (grain + at-most-one straw lot; nurse-crop termination mints no grain lot), `src/farmbench/engine/drying.ts#effectiveGradeForLot` (single sale-grade gate at all outlets), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/drying.ts#estimateDrying` + `#aerationEquilibriumMoisturePct` + `#binEntryAllowed`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` + `#binSpoilageLossBu` + `#binMixingSpoilageShare`, `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Committed oats bands (gate 13%, severe 16%, safe 12–13%, holding 120–168 h, 32 lb/bu) and catalog magnitudes (90 bu/ac, 400¢/bu, 2.5 bu/ac, N 60) carry `confidence: low` provenance — committed estimates, not calibrated truth.
