# Findings and fixes — sorghum (`sorghum`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and a paired negative/positive regression.

## F-SOR-01 — High: prompt premise of "no WATER_STRESS_KY entry" is stale; the explicit entry must be the audit basis

**Finding.** The prompt directs the audit to "trace the generic fallback to its live call site" on the premise that sorghum has no Ky entry. Current source carries an explicit entry — `src/farmbench/engine/yield.ts#WATER_STRESS_KY` includes `sorghum: { overall: 0.65 }` with a comment stating the deliberately shallow hedge (below corn's 1.3 overall / 1.5 flowering), and `src/farmbench/engine/yield.ts#waterStressCropIdFor` maps `sorghum → sorghum` (not a generic grain fallback). Any prior report claiming "no drought response" or "harsh generic fallback" describes historical source, not current behavior. The live drought-hedge claim is therefore explicit and flatter than corn's — which must be what the audit verifies. Evidence class: source-verified (current) + historical (stale premise).

**Fix.** Update the prompt/audit basis to the explicit entry: assert `waterStressCropIdFor('sorghum') === 'sorghum'`, assert the applied Ky band equals the committed 0.65 overall, and re-run the sorghum-vs-corn hot-dry comparison against the explicit curves. Keep the "report if harsher" check as a regression tripwire, not the default expectation.

**Negative regression.** Withhold water at boot on identical hot dry sites for `sorghum` and `corn` (seed 1, `standard`) and assert sorghum's `etDeficitYieldFactor` loss is flatter than corn's; if sorghum loss is equal or harsher, the finding reopens as Critical.

**Positive regression.** Irrigate both on schedule and assert both diagnostics read zero loss with no fallback-path divergence.

## F-SOR-02 — Medium: published lodging-loss and water-stress helpers are advisory-only

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` has no production invocation (live lodged-stand path is `src/farmbench/engine/yield.ts#lodgingStressFactor`), and `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller (live drought path is `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over the explicit sorghum Ky band). Treating either prompt anchor as a live multiplier would misstate frost/drought consequence. Evidence class: source-verified.

**Fix.** Mark both helpers advisory in the tool-facing crop guide and route `waterStressKyDiagnostics` as the single agent-facing drought readout; either wire `lodgingLossFactor` into harvest-loss composition with the single-writer stamp or deprecate the alias.

**Negative regression.** Lodge a sorghum stand and withhold water at boot; assert realized loss comes from `lodgingStressFactor` + `etDeficitYieldFactor` while the two aliases alone leave state unchanged.

**Positive regression.** On an unlodged, irrigated stand assert all paths return 1 / no loss with no spurious dockage.

## F-SOR-03 — Low: sorghum-vs-corn hedge economics need a committed multi-site artifact

**Finding.** The biological hedge (explicit 0.65 vs corn 1.3) is source-verified, but no committed multi-site economic artifact proves the hedge wins on hot dry sites and loses on good sites after full costs (seed, 100 vs 148 lb/ac N, fuel, drying, header). A source-only audit cannot convert the curve thesis into a profitability claim. Evidence class: committed-artifact (absence).

**Fix.** Commit a same-seed hot-dry vs good-site sorghum/corn comparison artifact (revenue, costs, NAV per site) from authoritative calibration; keep loss-floor and price-basis assertions exact (450¢/bu sorghum vs 460¢/bu corn).

**Negative regression.** Recompute both sites' profit from persisted score components and assert the published ordering holds; a hand-edited flag must fail the check.

**Positive regression.** After authoritative calibration, assert the hedge ordering (sorghum ahead hot/dry, behind on good ground) reproduces on seeds 1–3.

## Verified as current (not findings)

Live and not to be re-reported as gaps: `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (explicit `sorghum` 0.65) + `#waterStressCropIdFor` (`sorghum → sorghum`) + `#waterStressStageFor`, `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory` (grain lot only — no `straw_yielding` flag on sorghum), `src/farmbench/engine/harvest.ts#headerMismatchOutcome` (wrong-header field loss + dockage priced, scope decided in catalog/activation path), `src/farmbench/engine/drying.ts#effectiveGradeForLot` (single sale-grade gate), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (450¢/bu sorghum truth, no corn repricing), `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Committed sorghum bands (`grain-handling.json`: gate 14%, severe 18%, safe 13–13.5%, holding 24–36 h, 56 lb/bu) and catalog magnitudes (110 bu/ac, 450¢/bu, 70k seeds/ac, N 100, ceiling 38 °C) carry `confidence: low` provenance — committed estimates, not calibrated truth.
