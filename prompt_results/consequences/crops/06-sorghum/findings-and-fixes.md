# Findings and fixes — sorghum (`sorghum`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and paired regressions.

## F-SOR-01 — Medium: advisory aliases must not be cited as live multipliers

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` has no production caller (live: `src/farmbench/engine/yield.ts#lodgingStressFactor` via `src/farmbench/engine/agronomy.ts`), and `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller (live: `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over the explicit sorghum 0.65 band). Current source documents both as advisory-only. Miscitation would misstate frost/drought consequence. Evidence class: source-verified.

**Fix.** Route tool-facing guides to `waterStressKyDiagnostics` and `lodgingStressFactor` as the only live readouts; add an assertion test that the aliases alone mutate nothing.

**Negative regression.** Withhold water at boot + lodge a stand; assert realized loss comes only from `etDeficitYieldFactor` + `lodgingStressFactor`.

**Positive regression.** Irrigated, unlodged stand: all paths read 1 / no loss with no spurious dock.

## F-SOR-02 — Low: hedge economics need a committed multi-site artifact

**Finding.** The biological hedge is source-verified (explicit 0.65 vs corn 1.3/1.5), but no committed artifact proves the ordering (sorghum ahead on hot dry sites, behind on good sites) after full costs. Source-only audit cannot claim profitability. Evidence class: committed-artifact (absence).

**Fix.** Commit a same-seed hot-dry vs good-site sorghum/corn comparison (revenue, costs, NAV) from authoritative calibration; keep 450¢/bu vs 460¢/bu price bases exact.

**Negative regression.** Recompute both sites' profit from persisted score components; a hand-edited ordering flag must fail.

**Positive regression.** After calibration, assert the hedge ordering reproduces on seeds 1–3.

## Resolved since prior audit

- Prior "no Ky entry / generic fallback" premise: resolved — current source carries explicit `sorghum:{overall:0.65}` in `WATER_STRESS_KY` with a drought-hedge comment, `waterStressCropIdFor` maps `sorghum → sorghum`, and `waterStressStageFor` resolves every sorghum stage to `overall`. The updated prompt's explicit-curve basis is confirmed correct.
- Prior header-scope concern: verified resolved — `headerMismatchOutcome` prices wrong-header loss + dockage with scope decided in the catalog/activation path, consumed via the machine-capability path.
- Prior bushel/profile concern: verified resolved — `grainHandlingCropIdFor` returns sorghum's own profile (safe 13–13.5%) and settlement uses 450¢/bu sorghum truth.

## Verified as current (not findings)

`WATER_STRESS_KY` + `waterStressCropIdFor` + `waterStressStageFor` + `kyForCropStage`, `createCropStand`, `applyCropWorkOrderCompletion`, `harvestToInventory` (grain only), `headerMismatchOutcome`, `settledLotPriceCents`, `buildSettlementTicket`, `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `advancePestPressure`, `advanceWeedSeedbank`, `rotationPathogenPressure`, `scoreFarmRun`, `computeNav`, `assertStateInvariants`, dispatcher idempotency. Catalog magnitudes (110 bu/ac, 450¢/bu, 70k seeds/ac, N 100, ceiling 38 °C) carry `confidence: low` provenance.
