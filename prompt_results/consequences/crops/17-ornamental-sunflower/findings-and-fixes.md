# Findings and fixes (sunflower_flowers)

Ranked Critical, High, Medium, Low. Every finding carries an exact file and symbol fix with paired positive and negative regressions.

## F-SF-01 — High

Finding: Frost and heat hardiness gap: no `sunflower_flowers` entry in the frost table.

File and symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` has no `sunflower_flowers` key; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` has no ornamental caller.

Fix: Add a calibrated hardiness entry with a live gate caller, or document deliberate exposure handling.

Positive regression: Positive: expose bloom to frost after the fix; verify damage, alert, and grade effect. Negative: expose before the fix; verify the gap is reported with no invented threshold.

Negative regression: Positive asserts injury path. Negative asserts no fabricated damage.

## F-SF-02 — High

Finding: Grade-blind florist pricing: settlement uses market price rather than the persisted grade-discount path.

File and symbol: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` calls `src/farmbench/engine/markets.ts#marketPriceForLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` and `#GRADE_DISCOUNTS` have no florist caller.

Fix: Route florist settlement through persisted grade and `settledLotPriceCents`, or document the market-price basis.

Positive regression: Positive: settle florist_a versus cull; verify distinct revenue. Negative: relabel cull; verify refusal with no mint.

Negative regression: Positive asserts grade-sensitive revenue. Negative asserts no laundering.

## F-SF-03 — High

Finding: Oilseed alias risk: bunch lots must never convert through bushel, test-weight, self-heating, or crush logic.

File and symbol: `src/farmbench/catalog/schemas.ts#CROP_IDS` keeps `sunflower_flowers` distinct from `sunflower`; no bushel caller for flower lots was found, but no explicit alias guard was verified.

Fix: Add an explicit rejection guard where mass-based sale paths receive a flower lot id.

Positive regression: Positive: attempt bushel conversion; verify rejection with no posting. Negative: settle normally; verify bunch-denominated revenue only.

Negative regression: Positive asserts rejection. Negative asserts clean bunch settlement.

## F-SF-04 — Medium

Finding: Cooler occupancy accounting unverified for stem lots.

File and symbol: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, and `#COOLING_REQUIRED_CODE` exist; the minted lot path carries no verified cooler occupancy stamp.

Fix: Stamp the holding cooler on lot mint and enforce the full code.

Positive regression: Positive: fill the cooler; verify rejection of the next hold. Negative: hold without a cooler; verify the required-code block.

Negative regression: Positive asserts capacity gate. Negative asserts no uncooled sale.

## F-SF-05 — Medium

Finding: Enabling-tool linkage unverified for bloom, hive, cooler, and demand alerts.

File and symbol: `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` exist without full per-alert tool linkage.

Fix: Resolve every ornamental alert to a registered tool id.

Positive regression: Positive: trigger each alert; verify the named tool resolves. Negative: trigger an unlinked alert; verify gap reporting.

Negative regression: Positive asserts actionable alerts. Negative asserts no dead-end guidance.

## F-SF-06 — Low

Finding: Rollover caller for the three-cut counter inferred, not traced.

File and symbol: `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` and `#createFlowerCuttingState` exist; dedicated rollover caller unverified.

Fix: Pin the rollover caller and assert persistence.

Positive regression: Positive: roll over; verify preserved counters and settlements. Negative: replay; verify no duplicate posting.

Negative regression: Positive asserts persistence. Negative asserts replay safety.

## Verified as current (not findings)

Catalog identity for `sunflower_flowers` in `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` and `src/farmbench/catalog/schemas.ts#CROP_IDS`; cut windows and per-cut GDD in `src/farmbench/catalog/data/crops/sunflower_flowers.json`; `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_GRADES`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`, `#createFlowerCuttingState`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#flowerLotGrade`, `#advanceFlowerQuality`; `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`; `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`, `#flowerEnterpriseObservation`, `#FLORIST_DEMAND_MIN_BUNCHES`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`. Rotation membership `sunflower_flowers: sclerotinia` in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`.
