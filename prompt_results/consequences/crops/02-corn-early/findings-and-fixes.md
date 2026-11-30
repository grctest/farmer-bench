# Findings and fixes — corn early hybrid (`corn_early`)

Severity per shared contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized drift). Every finding has an exact symbol fix and paired regressions.

## F-CE-01 — High: calibrated settlement collapses the hybrid's distinct early window

**Finding.** `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` returns `'corn'` for both `corn` and `corn_early`. `src/farmbench/engine/crop-completion.ts` therefore calls `calibratedPlantingYieldFactor('corn', day)` for the hybrid, applying `CALIBRATED_PLANTING_WINDOWS.corn` (optimal DOY 110–125, late tiers 0.005/day from 131 and 0.015/day from 141). The hybrid's own `PLANTING_SLOPES.corn_early` entry (optimal day 115, 0.012/day late) and catalog optimum Apr 15–May 5 exist but are bypassed at settlement. A late hybrid plant that forfeits the −8-day frost escape is not penalised on the hybrid's own curve; the trade-off that motivates the crop is only advisory. Evidence class: source-verified.

**Fix.** Add `corn_early` to `CalibratedPlantingCropId` and publish a `CALIBRATED_PLANTING_WINDOWS.corn_early` entry matching `catalog/data/crops/corn_early.json` (optimal DOY ~105–125, late tiers starting after May 5), and change `calibratedPlantingCropForCrop` to return `'corn_early'` for that id. Keep the seed-bushel, market-price and elevator aliases unchanged — they are intentional and identity-preserving.

**Negative regression.** Plant `corn_early` at DOY 141 (May 21) and assert the applied fitness follows the hybrid tier, not `CALIBRATED_PLANTING_WINDOWS.corn`; assert the frost-escape window loss is visible in `get_field_status`.

**Positive regression.** Plant `corn_early` at DOY 115 (Apr 25) and assert zero timing penalty and the same market alias to `corn` price.

## F-CE-02 — High: paid drying cannot clear a hybrid lot's wet-holding clock

**Finding.** `src/farmbench/engine/harvest.ts#harvestToInventory` is called with `cropId: crop.id`, so a harvested hybrid lot carries `productId = corn_early`. `src/farmbench/engine/drying.ts#clearWetClockIfDry` and `#effectiveGradeForLot` find a grain-handling profile by exact `crop_id === lot.productId`; `src/farmbench/catalog/data/grain-handling.json` publishes only `corn` (safe storage 13–15%). For the hybrid, `safeMaxPct` is undefined, so `clearWetClockIfDry` returns the lot unchanged after drying or aeration; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` keeps incrementing `wetHoldingHours` nightly and the lot can be graded `sample` despite a successful paid recovery. The price/elevator aliases (`markets.ts#marketCrop`, `elevator.ts#buildSettlementTicket`) do not cover these two grade/wet-clock readers. Evidence class: source-verified + committed-artifact.

**Fix.** Introduce a single alias helper (e.g. `grainHandlingCropIdFor`) mapping `corn_early → corn` and use it in `clearWetClockIfDry` and `effectiveGradeForLot`, matching the existing alias in `crop-completion-harvest.ts`. Keep the profile lookup otherwise unchanged.

**Negative regression.** Harvest an early hybrid lot above 15% moisture with a wet-clock stamp, run a paid drying pass to ≤14%, and assert `wetHoldingHours` is cleared and the lot is no longer `sample`-graded; before the fix, assert the clock persists.

**Positive regression.** Harvest a `corn` lot under identical conditions and assert the same drying pass clears the clock and preserves grade, proving the fix does not alter the reference crop.

## F-CE-03 — Medium: IP approved-SKU alias leaves the off-type gate as the only hybrid defence

**Finding.** `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` normalizes `seed-corn_early` (and `seed-corn_early::...`) to `seed-corn`, so the hybrid's cheaper seed satisfies the `ip_corn` approved-SKU obligation. The programme's 2% off-type gate (`#OFF_TYPE_TOLERANCE_PCT`, `#offTypeToleranceMet`, `#specialtyIdentityGates`) and the `observeToolEntries` document requirements are the remaining defences. Both gates are source-verified; their combined behavior on a hybrid lot is not runtime-probed, so a premium mint cannot be excluded from source alone. Evidence class: source-verified (combined behaviour unverified).

**Fix.** Record the planted `varietyId` on the lot at harvest and have `specialtyIdentityGates` fail `ip_corn` when a `corn_early` variety is present unless the filed off-type sample is inside tolerance, with an explicit `IDENTITY_GATES_FAILED` reason and alert.

**Negative regression.** Plant `corn_early_95rm`, file IP documents but an off-type sample above 2%, and assert `identityPreservedSettlementCents` pays commodity/feed value and no IP premium cash.

**Positive regression.** Plant an approved non-hybrid SKU with a passing sample and assert the full IP premium posts once.

## F-CE-04 — Medium: frost-escape economics require external counterfactual data

**Finding.** The hybrid's earlier 1,250-GDD maturity and Sep 5–Oct 15 harvest are committed catalog facts and its seed is 4% cheaper (9,408 vs 9,800¢/ac), but the 195 bu/ac ceiling and 0.55 disease resistance offset them. Whether the frost escape pays is not derivable from source alone; the committed reference year is unprofitable on seeds 1–3 and fixed-cost/yield calibration is an external-data gap. Evidence class: committed-artifact.

**Fix.** Add a fixed-seed `realism_v1` frost-pocket counterfactual under `runLensCounterfactual` comparing `corn` and `corn_early` after the same frost event; publish the delta with provisional tagging until calibrated.

**Negative regression.** Apply the frost to a late hybrid that has forfeited the escape and assert a yield loss with no phantom premium.

**Positive regression.** Apply the same frost to an on-time hybrid and an equivalently timed corn and assert the hybrid retains a payable yield advantage consistent with its catalog window.

## F-CE-05 — Low: no standard-ruleset alert for the timing-alias divergence

**Finding.** `outsideCatalogWindowWarning` quotes the hybrid's catalog window, while settlement applies the corn calibrated window through `calibratedPlantingCropForCrop`. No `buildObservation` alert discloses the mismatch, so an agent can act on a window the engine does not price. Evidence class: source-verified.

**Fix.** Have `plantingWindowDeadlines` and `buildDayPrompt` publish both the catalog window and the settlement curve, with an `enablingTool` for the replant decision.

**Negative regression.** Plant at DOY 130 and assert the observation discloses the settlement penalty tier actually applied.

**Positive regression.** Plant in the true optimum and assert no misleading late-window alert appears.

## Verified as current (not findings)

Intentional, identity-preserving aliases that are live and should not be re-flagged: `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` (bushel weight), `src/farmbench/engine/markets.ts#marketCrop` (price), `src/farmbench/engine/elevator.ts#buildSettlementTicket` (elevator moisture/drying gate), `src/farmbench/engine/crop-completion-harvest.ts` (harvest handling profile), `src/farmbench/engine/crop-completion.ts#resolveVarietyTraits` (SKU row lookup), `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand` (hybrid spread band), and the `corn_early` GDD/population mappings in `src/farmbench/engine/crop-zones.ts`. All catalog magnitudes remain `confidence: low` estimates.
