# Findings and fixes — winter wheat (`winter_wheat`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and a paired negative/positive regression.

## F-WW-01 — Critical: year-offset harvest is unreachable on the default 365-day horizon

**Finding.** `winter_wheat` carries `year_offset = 1` (committed-artifact: `catalog/data/crops/winter_wheat.json`, harvest Jul 5–20). `src/farmbench/tools/registry-work-order-harvest.ts` gates any crop with `(datedHarvest.year_offset ?? 0) >= 1` against an absolute-day window starting at day 365 and returns `OUTSIDE_HARVEST_WINDOW` with `reason: year-offset harvest is unreachable in a 365-day run` plus `requiredHorizonDays`. Source-derived arithmetic confirms the prompt's own estimate: harvest falls near run days 551–566, outside any 365-day run. A 365-day audit therefore cannot trigger, settle, or value the wheat harvest at all. Evidence class: source-verified + committed-artifact.

**Fix.** Keep the guard, but make the wheat path horizon-explicit: have `plantingWindowDeadlines` / harvest planning surface `requiredHarvestHorizonDays(crop.id, yearOffset)` at plant time (autumn year one), and have the consequence docs/runner default wheat runs to 730 days. Do not mint, estimate, or carry phantom revenue inside 365-day runs.

**Negative regression.** Bind an autumn `winter_wheat` plant on seed 1 / `standard` / 365 days and assert any year-one harvest attempt returns `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays`, mints no lot, posts no revenue, and leaves NAV without inventory.

**Positive regression.** Repeat on a 730-day horizon and assert the Jul 5–20 year-two harvest completes once via `applyCropWorkOrderCompletion` → `harvestToInventory`, posting one grain lot and at most one straw lot with costs in year one and revenue in year two.

## F-WW-02 — High: no committed 730-day replay artifact proves split-year once-only settlement

**Finding.** The split-year legs (autumn costs year one, grain + straw revenue year two) are each keyed once in source (`isBoundWorkOrder`, order-id-keyed completion, deterministic `L-<order.id>-ELEV` haul, `(run_id, tick, state_hash)` snapshot dedup), but no committed artifact replays a wheat run across day 365 to prove no silent reset or double-post. The persistence claim is therefore wiring, not demonstrated durability. Evidence class: source-verified.

**Fix.** Commit a 730-day scripted wheat run (seed 1, `standard`): snapshot immediately before/after day 365, diff stand stage, chill hours, work orders, inventory and ledger, then replay and assert identical ledger/NAV. Fail the check on any diff or double-post.

**Negative regression.** Reload a snapshot across day 365 and assert stand stage, `vernalizationHours`, seedbank, pathogen pressure, lot condition and ledger are byte-identical with no duplicated entries.

**Positive regression.** Complete the year-two harvest after the boundary and assert grain + straw lots and revenue post exactly once.

## F-WW-03 — Medium: legacy water-stress helper is advisory-only for wheat

**Finding.** `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller; the live heading-stage drought effect is `etDeficitYieldFactor` using `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (small-grain `boot_anthesis` 1.3 band) surfaced via `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Treating the prompt's `waterStressFactor` anchor as a live multiplier would overstate drought consequence. Evidence class: source-verified.

**Fix.** Mark the helper advisory in the tool-facing crop guide and route `waterStressKyDiagnostics` as the single agent-facing drought readout; do not add it as a second yield multiplier.

**Negative regression.** Withhold water at heading and assert loss comes from the Ky path while `waterStressFactor` alone leaves state unchanged.

**Positive regression.** Irrigate on schedule and assert diagnostic loss is zero with no double-counted stress.

## F-WW-04 — Low: two planting-fitness curves coexist at the autumn window edge

**Finding.** `calibratedPlantingYieldFactor` is selected whenever `calibratedPlantingCropForCrop('winter_wheat') !== null`, so legacy `PLANTING_SLOPES` values are not applied at settlement. Deterministic, not a defect, but published vs applied slopes can diverge at the Oct 5 edge — agent friction. Evidence class: source-verified + committed-artifact.

**Fix.** Publish the authoritative curve in `plantingWindowDeadlines` and have `outsideCatalogWindowWarning` quote the calibrated tiers.

**Negative regression.** Plant near Oct 5 and assert the applied penalty follows the calibrated tier, not the legacy slope.

**Positive regression.** Plant inside Sep 1–20 and assert penalty is zero under both curves.

## Verified as current (not findings)

Live and not to be re-reported as gaps: `src/farmbench/engine/phenology.ts#vernalizationSatisfied` + `#stageForStandGdd` (un-vernalized flowering/grain-fill/mature held at `vegetative`; warm-autumn control N1 holds), `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` (600 h), `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory` (grain + at-most-one straw lot), `src/farmbench/engine/drying.ts#effectiveGradeForLot` (single sale-grade gate), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Committed wheat bands (`grain-handling.json`: drying gate 13.5%, severe 16%, safe 12–13.5%, test weight 60 lb/bu) and catalog magnitudes (80 bu/ac, 600¢/bu, 1.35M seeds/ac, N 90) carry `confidence: low` provenance — reported as committed estimates, not calibrated truth.
