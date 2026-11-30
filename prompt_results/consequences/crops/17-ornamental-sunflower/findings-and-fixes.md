# Findings and fixes (ornamental sunflower)

Ranked Critical, High, Medium, Low. Every finding carries an exact file/symbol fix with paired positive and negative regressions.

## F-SF-01 — Medium

Finding: Settled sclerotinia timing/grade gate is oilseed-only; `sunflower_flowers` shares the host group but never reaches the settled timing gate.

File and symbol: `src/farmbench/engine/crop-quality.ts` (sclerotinia branch covers only `dry_bean`/`sunflower`); `src/farmbench/engine/crop-completion-harvest.ts` (disease branch covers only `dry_bean`/`sunflower`); host membership at `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`sunflower_flowers: sclerotinia`).

Fix: Extend the settled `sclerotiniaTimingGrade` consumption to `sunflower_flowers` (and `cut_flowers`) with a calibrated ornamental profile, or document the deliberate exclusion with a caller-side reason.

Positive regression: Rotate sunflower_flowers after sunflower with pressure after the fix; verify the timing grade consumes pressure and lowers the bunch grade with one posting.

Negative regression: Attempt the same rotation before the fix; verify only the generic `refinedRotationQualityFactor` applies and no timing grade is claimed.

## F-SF-02 — Low

Finding: Cooler load-counter reconciliation between minted-stem inventory and `flowerCoolerLoadBunches` is untraced; the lot stamp is verified but the capacity ledger tie is not.

File and symbol: `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (stamps `heldStorageQuality`); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerLoadBunches`; `src/farmbench/tools/registry/storage.ts#holdFlowers`.

Fix: Pin the caller that increments cooler load at mint (or document hold-time-only accounting) and add a capacity regression that fills the cooler then mints.

Positive regression: Fill the cooler then cut; verify the next hold is refused with `COOLER_FULL_CODE` and the minted lot carries failed-holding state.

Negative regression: Hold within capacity; verify no spurious full-code and normal florist settlement.

## Resolved since prior audit

- Prior F-SF-01 (frost hardiness gap): RESOLVED. `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` now carries `sunflower_flowers: 2` with provisional disclosure in `src/farmbench/engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; the live `src/farmbench/engine/weather.ts#frostHarvestGate` chain (work-order harvest caller, advice-tool caller) reads it.
- Prior F-SF-02 (grade-blind florist pricing): RESOLVED. `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` now resolves the effective sale grade via `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (failed holding → cull) and prices every taken bunch through `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` with the grade; the booked lot value is only a cost basis.
- Prior F-SF-03 (oilseed alias risk): RESOLVED. `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` now guards spot, quote, elevator, drying, food-safety, and market-system outlets; `src/farmbench/engine/flower-contract.ts#isFlowerCropId` rejects oilseed `sunflower`; the `oil_crush` channel is pound-only for `sunflower`.
- Prior F-SF-04 (cooler occupancy unverified): RESOLVED in substance. `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` pauses cooler-less cuts (`COOLING_REQUIRED_CODE`, stand intact); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` refuses over-capacity holds (`COOLER_FULL_CODE`); `src/farmbench/tools/registry/storage.ts#holdFlowers` stamps setpoints and owning structure on the lot. Only the load-counter tie remains (new F-SF-02, Low).
- Prior F-SF-05 (enabling-tool linkage): RESOLVED. Cooler, capacity, settlement-refusal, and enterprise observations all carry `enablingTool` (`hold_flowers`, `sell_direct`); `src/farmbench/engine/observe-alerts.ts` routes cooler/flower ids to tools.
- Prior F-SF-06 (rollover caller): RESOLVED in substance. `src/farmbench/engine/state/invariants.ts` pins cutting-state bounds; `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` preserves the settlement audit; keyed once-per-day settlements (`ALREADY_SETTLED`) make replay safe.

## Verified as current (not findings)

Catalog identity `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` + `src/farmbench/catalog/schemas.ts#CROP_IDS`; cut windows and per-cut GDD in `src/farmbench/catalog/data/crops/sunflower_flowers.json`; `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_GRADES`, `#createFlowerCuttingState`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#flowerLotGrade`, `#advanceFlowerQuality`, `#persistedFlowerSaleGrade`; `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`, `#flowerLotHoldingFailed`; `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`, `#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`, `#flowerEnterpriseObservation`; `src/farmbench/engine/bees.ts` (`sunflower_flowers: fs25_boosted`); `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; rotation membership `sunflower_flowers: sclerotinia` in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`.
