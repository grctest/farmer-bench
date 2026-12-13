# Stage 2 - Stone scoring

Question: trace `stoneBruiseDockagePct`; is a stony field's dockage computed and stored on the lot?

## Evidence chain

- Pure authority: `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` (`soil-grading.ts:336-339`) = `min(3, trunc(load)) * 0.04`, so 0 / 0.04 / 0.08 / 0.12.
- Crop sensitivity: `soil-grading.ts#stoneDockageSensitivityForCrop` (`soil-grading.ts:324-333`) = 1.5 root crops (`potato`, `sugar_beet`, `dry_bean`), 0.5 small grains (`oats`, `barley`, `winter_wheat`), 0.6 fruit (`pumpkin`), 0.7 oilseeds (`sunflower`, `canola`), else 1.
- Harvest call site: `src/farmbench/engine/crop-completion-harvest.ts:693-698` gates on `isStoneSensitiveCrop(crop.id)` and computes `stoneDockage = stoneBruiseDockagePct(stoneLoad) * stoneDockageSensitivityForCrop(crop.id)`.
- Quantity application: `crop-completion-harvest.ts:1309-1318` multiplies harvested quantity by `(1 - stoneDockage)`.
- Quality application: `crop-completion-harvest.ts:700-734` passes `stoneLoad` and `cropId` into `soilGradingQualityFactor`; `soil-grading.ts:533-558` multiplies in `stoneQualityFactor(input.stoneLoad, input.cropId)` which is `max(0.7, 1 - dockage * sensitivity)` (`soil-grading.ts:258-264`). The result is multiplied into `settledValueFactor` at `crop-completion-harvest.ts:1251-1263`.
- Stored on the lot: `harvestToInventory` receives the reduced `harvestedQuantity` and `valueCentsPerUnit` (`crop-completion-harvest.ts:1295-1357`), so both docks are persisted in the lot.

## What works

The dockage is computed from persisted field state, is crop-aware, is bounded, and is applied at the one harvest settlement path. Non-sensitive crops get no dock (`stoneLoad` is passed as `undefined`), matching the published sensitivity table.

## What is broken or missing

- **The same stone load is docked twice with no combined disclosure.** For potato at load 3: quantity loses 18% (`0.12 * 1.5`) and value loses 18% (`stoneQualityFactor` = 0.82), i.e. about 32.8% of gross value, while `stoneBruiseRiskPct` publishes 18%. Whether the double dock is intended is not stated in `lat.md/enterprise-economics.md` or `lat.md/crops.md`; the docs describe one 0.04/load bruise dock.
- `stoneQualityFactor` has no separate production caller; it is reached only through `soilGradingQualityFactor`. That is fine (single authority), but it means the value-side dock is invisible in the harvest explain block except as an aggregate `soil-grading` limiter (`observe-views.ts:2610-2617`).

## Agent impact

An agent that reads the published 18% risk and decides the pick pass is not worth it will actually lose ~33% on a root crop. The decision threshold is wrong by the quantity-side share.

## Fix

Either (a) apply the stone dock once (keep the quantity dock and remove the stone term from `soilGradingQualityFactor`, or vice versa), or (b) keep both and publish the combined figure: add `stoneCombinedLossPct = 1 - (1 - stoneDockage) * stoneQualityFactor(load, cropId)` to the field observation and the harvest explain block. Document the two legs in `lat.md/enterprise-economics.md` if both are intended.
