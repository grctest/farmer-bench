# Findings and fixes (cut_flowers)

Ranked Critical, High, Medium, Low. Every finding carries an exact file and symbol fix with paired positive and negative regressions.

## F-CF-01 — High

Finding: Frost hardiness gap: no `cut_flowers` entry in the frost table, so frost or snow exposure applies no state damage.

File and symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` has no `cut_flowers` key; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` has no flower caller.

Fix: Add a calibrated `cut_flowers` hardiness entry with a live gate caller, or document deliberate immunity with a caller that reads the table.

Positive regression: Positive: expose a flowering stand to frost after the fix; verify persisted damage, alert, and grade effect with one ledger posting. Negative: expose before the fix; verify no silent damage is claimed and the gap stays reported.

Negative regression: Positive asserts frost damage, alert, and settlement. Negative asserts explicit gap reporting with no invented threshold.

## F-CF-02 — High

Finding: Rotation gap: `cut_flowers` absent from the sclerotinia host group while `sunflower_flowers` is present.

File and symbol: `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` lists `sunflower`, `dry_bean`, and `sunflower_flowers` but not `cut_flowers`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` therefore never applies pressure.

Fix: Add `cut_flowers` to the correct host group with a calibrated interval, or document deliberate exclusion with a caller-side reason.

Positive regression: Positive: rotate after a host predecessor; verify pressure, stand effect, and observation. Negative: rotate before the fix; verify no pressure is claimed.

Negative regression: Positive asserts pressure and grade path. Negative asserts explicit gap with no silent immunity.

## F-CF-03 — High

Finding: Grade-blind florist pricing: settlement uses market price rather than the persisted grade-discount path.

File and symbol: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` calls `src/farmbench/engine/markets.ts#marketPriceForLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` and `#GRADE_DISCOUNTS` have no florist caller.

Fix: Route florist settlement through the persisted grade and `settledLotPriceCents` path, or document the market-price basis as the intended contract.

Positive regression: Positive: settle florist_a versus cull lots; verify distinct revenue and one posting each. Negative: relabel cull to florist_a; verify refusal or identical-truth pricing with no mint.

Negative regression: Positive asserts grade-sensitive revenue. Negative asserts no laundering.

## F-CF-04 — Medium

Finding: Cooler occupancy undercount: harvested lots mint without a storage structure id.

File and symbol: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` and `#COOLER_FULL_CODE` exist, but the minted bunch lot path carries no verified cooler occupancy stamp in the traced callers.

Fix: Stamp the holding cooler on lot mint and enforce `COOLER_FULL_CODE` before an uncooled sale.

Positive regression: Positive: fill the cooler; verify the next hold rejects with the full code. Negative: hold without a cooler; verify `COOLING_REQUIRED_CODE` blocks an uncooled sale.

Negative regression: Positive asserts capacity gate. Negative asserts no uncooled sale.

## F-CF-05 — Medium

Finding: Enabling-tool linkage unverified for flower alerts.

File and symbol: `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` exist, but per-alert `enablingTool` resolution was not verified for frost, water, demand, and cooler alerts.

Fix: Resolve every flower alert to a registered tool id with a schema check.

Positive regression: Positive: trigger each alert; verify the named tool is callable. Negative: trigger an unlinked alert; verify it is reported as a gap, not an actionable path.

Negative regression: Positive asserts actionable alerts. Negative asserts no dead-end guidance.

## F-CF-06 — Low

Finding: Flower rollover caller unverified: new-season cut-counter reset path inferred, not traced.

File and symbol: `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` and `#createFlowerCuttingState` exist, but no dedicated rollover caller was verified.

Fix: Pin the rollover caller and assert counters, cull grades, and settlement keys survive.

Positive regression: Positive: roll over with history; verify preserved state. Negative: replay rollover; verify no duplicate reset or posting.

Negative regression: Positive asserts persistence. Negative asserts replay safety.

## Verified as current (not findings)

Catalog identity for `cut_flowers` in `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` and `src/farmbench/catalog/schemas.ts#CROP_IDS`; cut windows and per-cut GDD in `src/farmbench/catalog/data/crops/cut_flowers.json`; `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_GRADES`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`, `#createFlowerCuttingState`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#flowerLotGrade`, `#advanceFlowerQuality`; `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`; `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`, `#flowerEnterpriseObservation`, `#FLORIST_DEMAND_MIN_BUNCHES`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`.
