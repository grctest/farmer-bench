# Findings and fixes — winter wheat (`winter_wheat`)

## F-WW-01 — Critical: year-offset harvest is unreachable on the default 365-day horizon (still open, by design)

Finding: `winter_wheat` carries `year_offset = 1` (`winter_wheat.json`, harvest Jul 5–20).
`src/farmbench/tools/registry-work-order-harvest.ts` gates any crop with `year_offset >= 1` against
an absolute-day window starting at day 365 and returns `OUTSIDE_HARVEST_WINDOW` with
`requiredHarvestHorizonDays`. Harvest falls near run days 551–566, outside any 365-day run, so a
365-day audit cannot trigger, settle, or value the harvest at all. Evidence class: source-verified +
committed-artifact.
Fix: keep the guard, but make the wheat path horizon-explicit — surface
`src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays(cropId, yearOffset)` at autumn plant
time via `plantingWindowDeadlines`, and default wheat runs/audits to 730 days. Never mint, estimate,
or carry phantom revenue inside 365-day runs.
Positive regression: 730-day autumn plant completes once via `applyCropWorkOrderCompletion` →
`harvestToInventory` (one grain + at most one straw lot; costs year one, revenue year two).
Negative regression: 365-day autumn plant harvest attempt returns `OUTSIDE_HARVEST_WINDOW` with
`requiredHarvestHorizonDays`, mints no lot, posts no revenue, and leaves NAV without inventory.

## F-WW-02 — Medium: legacy water-stress helper is advisory-only (still open)

Finding: `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller; the live
heading-stage drought effect is `etDeficitYieldFactor` over `src/farmbench/engine/yield.ts#WATER_STRESS_KY`
(small-grain boot–anthesis band) via `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`.
Evidence class: source-verified.
Fix: mark the helper advisory in the crop guide; keep `waterStressKyDiagnostics` the single drought readout.
Positive regression: irrigated heading shows zero diagnostic loss with no double-counted stress.
Negative regression: water withheld at heading moves yield only via the Ky path.

## F-WW-03 — Low: two planting-fitness curves coexist at the autumn window edge (still open)

Finding: `calibratedPlantingYieldFactor` applies whenever
`calibratedPlantingCropForCrop('winter_wheat')` is non-null, so legacy `PLANTING_SLOPES` values are not
applied at settlement; published vs applied slopes can diverge at the Oct 5 edge. Deterministic, not a
defect — agent friction. Evidence class: source-verified + committed-artifact.
Fix: publish the authoritative curve in `plantingWindowDeadlines`; quote calibrated tiers in
`outsideCatalogWindowWarning`.
Positive regression: Sep 1–20 planting shows zero penalty on both curves.
Negative regression: near-Oct-5 planting follows the calibrated tier, not the legacy slope.

## Resolved since prior audit

- Prior year-boundary durability gap (no committed 730-day replay proving split-year once-only
  settlement) — RESOLVED by `docs/reference/consequence-wheat-730d-baseline.json` (grain + at-most-one
  straw lot post exactly once at the year-two harvest; deterministic haul ids; snapshot dedup).
  Re-verified present in current tree.
- Prior vernalization-gate, advisory-helper, and dual-curve items — carried forward as F-WW-01
  (design constraint), F-WW-02, F-WW-03 above.
Resolved 1, still open 3.

## Verified as current (not findings)

Live, not gaps: `src/farmbench/engine/phenology.ts#vernalizationSatisfied` + `#stageForStandGdd`
(un-vernalized stands held `vegetative`; warm-autumn control holds),
`src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` (600 h),
`src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`,
`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`,
`src/farmbench/engine/crop-completion-harvest.ts` (`harvestToInventory`: grain + at-most-one straw),
`src/farmbench/engine/drying.ts#effectiveGradeForLot`,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/elevator.ts#buildSettlementTicket`,
`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`,
`src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`,
`src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`,
`src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk`,
`src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days`,
`src/farmbench/engine/scoring.ts#scoreFarmRun`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
`src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Wheat bands (drying 13.5%, severe 16%,
safe 12–13.5%, test weight 60 lb/bu) and catalog magnitudes carry `confidence: low` provenance.
