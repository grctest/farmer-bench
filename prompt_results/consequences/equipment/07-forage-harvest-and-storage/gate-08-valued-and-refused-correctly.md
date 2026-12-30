# Gate 8 — Valued and refused correctly

**Verdict: Partial.** Forage price, book value, resale and auction consume persisted quality/moisture/condition truth, and caller grade/moisture labels are ignored. However, the severe-moisture buyer refusal branch and the heating/unsaleable branch are unreachable through the live bale path, and the winter ration path bypasses the shared unsafe-forage consumption gate.

## Lot valuation and refusal (canonical reader)

| Input | Source of truth | Effect | Source symbol | Evidence |
|---|---|---|---|---|
| Quality | `windrow.qualityPct` multiplied by `forageBaleQualityFactor` and `balerCalibrationLossPct` | `valueCentsPerKg = max(6, round(18 × q/100 × moisture × salvage × pricingFactor))`; quantity also × quality factor | `engine/forage.ts#baleForage` | source-verified |
| Moisture | windrow `moisturePct` | `moistureFactor` 0.75 above safe band; combustion risk derived | `engine/forage.ts#baleForage` | source-verified |
| Cut timing / rain | `daysDelayed`, `rainHits` | `foragePriceFactor` (1.08 early, −1.5%/d floor 0.75, rain ×0.85); grade via `harvestQualityOverlay` + `baleMustinessGradeCap` | `engine/harvest.ts#foragePriceFactor`, `engine/crop-quality.ts#alfalfaForageQuality` | source-verified |
| Lab result | `testedRfv` | revalues lot and inventory `valueCents`; sale quote uses RFV/100 (0.6–1.2) | `engine/forage.ts#advanceForageNight`, `tools/registry/markets.ts#sell_forage` | source-verified |
| Storage rod | `storageQuality.storageLossPct` (from `FORAGE_STORAGE.monthlyLossPct/100`) | sale market quote × (1 − spoilage share, capped 0.95) | `tools/registry/markets.ts#sell_forage` | source-verified |
| Grade | persisted `grade` (US No.1/US No.2/sample) | `qualityAdjustedPriceCents` grade discount; `settledLotPriceCents` takes min(book per unit, grade-adjusted market) | `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Caller grade/moisture | `ignoredArgs` (`key === 'grade'`, `cropId` or `crop`) | caller label cannot clear state truth | `tools/registry/markets.ts#sell_forage` | source-verified |
| Unsafe flag | `isUnsafeForageLot` (grade unsafe OR moisture ≥22 OR `foragePriceFactor <= 0.75`) | shared consumption gate; waste disposal once | `engine/waste-system.ts#isUnsafeForageLot`, `#unsafeForageConsumptionBlock` | source-verified |

## Implement valuation
- `resaleValueAtCondition` is used by `get_machinery_status`, `sell_machine`, `list_machine_auction` (`auctionRealisedGrossCents`) and `withRecomputedResale` after wear/cold exposure. Condition, hours and age drive the realized value; damage from mulcher/roller/mowing failures persists through `condition`.
- Machinery is insurable through `non-crop-insurance` asset class `equipment` (`assetClassForPolicyId` resolves `machineId`/`equipmentId`).

## Refusals that work
- Buyers refuse the lot if `cropQualityRefusal` returns `zeroPayable` (generic crop-quality gate).
- Lots with `grade:'unsafe'` return `UNSOUND_LOT`/refusal.
- `forageLotSaleBlockReason` returns `WET_BALING_COMBUSTION_RISK` for `unsaleable`, moisture ≥22 or `haySiloHeatingRisk` — **but see below**.
- Wrong crop: `machineCapabilityVerdict` refuses `CROP_SCOPE_MISMATCH` (scope belongs to bound implement, not caller label).

## Broken / unreachable refusal seams
- **F8**: `baleForage` rejects `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22). Because `heating` and `unsaleable` in `advanceForageNight` require `>= 22`, and `haySiloHeatingRisk` requires `> 22`, the `WET_BALING_COMBUSTION_RISK` sale refusal and the `unsaleable` path are unreachable via `manage_forage`. A 21.9% bale sells with a 0.75 moisture factor and only a combustion draw.
- **F6**: the winter ration `consumeStoredForage` does not apply `unsafeForageConsumptionBlock`, so a wet/combustion-risk lot can still be fed. The shared gate is enforced only in the `waste-system` disposal pass and spot-sale paths, not at the herd trough.
- **F5**: the barn bale `BALE_COMBUSTION_WARNING` sees no `manage_forage` bales.
- **F2**: the Night baler quality-debit branch never matches a real lot id so its outcome never reaches valuation.
- **F12**: no machinery-safety incident affects worker availability or resale from mower/mulcher operation specifically.
- **H7 (anti-laundering):** `rake_forage` has no once-per-windrow guard and adds `+2` `qualityPct` on every completion, so repeated rake orders can drive a rain-degraded windrow to 100 and inflate bale value and quantity without new forage.

## Tested value/refusal consistency
- The same `foragePriceFactor` persisted on the lot feeds `valueCents` (book), and `settledLotPriceCents` caps the payable at book value: `min(bookPerUnit, gradeAdjustedMarketPrice)`. So the timing/rain haircut reaches both book and realized price; no caller can inflate either.
- `hayGrade` is only set for alfalfa with a crop stand; for `cover_mix` the inventory grade is absent, so the generic grade discount is neutral.
