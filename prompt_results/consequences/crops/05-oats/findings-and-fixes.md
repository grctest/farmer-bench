# Findings and fixes — oats (`oats`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and paired regressions.

## F-OATS-01 — Low: lodging-loss alias remains advisory-only (guardrail)

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` has no production caller; live lodged-stand loss is `src/farmbench/engine/yield.ts#lodgingStressFactor` in the agronomy-to-harvest pass. Current source now annotates this explicitly (`timing-curves.ts` comment routes live loss to `lodgingStressFactor`; `agronomy.ts` consumes it), so the risk is miscitation, not missing consequence. Evidence class: source-verified.

**Fix.** Keep the alias but add a catalog-assertion test that a lodged oats stand loses yield only through `lodgingStressFactor` and that calling `lodgingLossFactor` alone mutates nothing; fail if harvest settlement ever routes through the alias.

**Negative regression.** Lodge an oats stand, call `lodgingLossFactor` alone, and assert no persisted stand/lot/NAV change.

**Positive regression.** Lodge the same stand through a full tick-to-harvest pass and assert the realized lot is reduced via `lodgingStressFactor` with no spurious extra dock.

## F-OATS-02 — Low: legacy water-stress helper remains advisory-only (guardrail)

**Finding.** `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller; live boot-stage drought is `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (small-grain `boot_anthesis`), surfaced via `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Source now documents the helper as advisory-only. Evidence class: source-verified.

**Fix.** Route the tool-facing crop guide to `waterStressKyDiagnostics` as the single agent-facing drought readout; never add `waterStressFactor` as a second multiplier.

**Negative regression.** Withhold water at boot and assert loss comes from `etDeficitYieldFactor` while `waterStressFactor` alone leaves state unchanged.

**Positive regression.** Irrigate on schedule and assert diagnostics read zero with no double-counted stress.

## F-OATS-03 — Low: 32 lb/bu basis needs a pinning test at every call site

**Finding.** The 32 lb/bu basis is correct in committed artifacts (`BUSHEL_WEIGHT_POUNDS.oats = 32` in `src/farmbench/core/units.ts`; `SEED_BUSHEL_CROP` maps `oats → oats`; `seedPopulationForCrop` bridges 2.5 bu/ac; grain-handling oats profile pins test weight 32 lb/bu with safe storage 12–13%). No live mis-routing found — guardrail gap, not live defect. Evidence class: source-verified + committed-artifact.

**Fix.** Add a catalog-assertion test pinning oats seed debit, lot test weight, and settlement basis to 32 lb/bu at plant, replant, harvest, and sale; fail on any 56/60 lb/bu default substitution.

**Negative regression.** Debit 2.5 bu/ac oats seed and assert the seed-count bridge uses 32 lb/bu.

**Positive regression.** Settle a sound oats lot and assert the ticket uses the oats profile (400¢/bu reference), not corn's 56 lb/bu profile.

## Resolved since prior audit

- Prior lodging-alias and water-helper findings: resolved-by-annotation — current source explicitly marks `lodgingLossFactor`/`waterStressFactor` advisory and routes live loss through `lodgingStressFactor`/`etDeficitYieldFactor` (`src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/timing-curves.ts`). Retained above as Low guardrails only.
- Prior bushel-routing concern: verified resolved — `SEED_BUSHEL_CROP` maps `oats → oats`, `BUSHEL_WEIGHT_POUNDS.oats = 32`, and the oats grain-handling profile pins 32 lb/bu.
- Prior nurse-crop phantom-lot concern: verified resolved — `harvestToInventory` mints grain plus at-most-one straw lot only for harvested stands; termination mints nothing.
- Prior economic-viability flag: remains open by design (see F-OATS-04 in prior numbering) — no committed profitable reference; not re-reported as a defect here beyond gate 10.

## Verified as current (not findings)

`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/drying.ts#estimateDrying` + `#binEntryAllowed` + `#mycotoxinRiskIndex` + `#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` + `#binSpoilageLossBu` + `#binMixingSpoilageShare`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/scoring.ts#scoreFarmRun` + `#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, dispatcher idempotency. Catalog magnitudes (90 bu/ac, 400¢/bu, 2.5 bu/ac, N 60) carry `confidence: low` provenance — committed estimates, not calibrated truth.
