# Stage 2 - Harvest moisture: `drydownMoisture` from field conditions into the lot

## What the loop needs

The moisture an agent eventually sells should come from the field's weather-driven drydown, be observable before harvest, and be carried onto the harvested lot unchanged.

## Source trace

- **Settlement model:** `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` computes harvest moisture from the stand's maturity date, the crop's catalog drydown rate, field rewetting, and the weather series (`calibratedFieldDrydownRate`, `estimateCalibratedHarvestMoisturePct`). It is called by `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (line ~528) and by zoned settlement `src/farmbench/engine/crop-zone-commit.ts` (line ~335).
- **Observation:** the same helper feeds `src/farmbench/engine/observe-views.ts#harvestExplainView` (line ~2421), which is attached inside `FieldObservation` as an `explain.qualitySplit` block (`observe.ts` FieldObservation type, line ~852; view assembly line ~2721). `lat.md/crops.md` ("Yield and harvest") documents this as one bounded explain block that calls the same helpers harvest settlement calls.
- **The helper in question:** `src/farmbench/engine/harvest.ts#drydownMoisture` is a simple `initial - days * rate` clamp (default 0.5 %/day, floor 8). Its only caller is `moistureSettlementPreview` (`harvest.ts:1036`), itself called only from `observe-views.ts:898` and `logistics.ts:1899` (result preview).

## What works

- Harvest moisture is a real, weather-derived number, not a constant. It is stored on the lot at harvest and is observable in the field explain block before the combine runs.
- Post-harvest drydown is also modelled for real in `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (nightly stored-quality aging), which is the settlement-side consumer.

## What is broken or missing

- `drydownMoisture` is **not** the field model and has no settlement caller. The observation shows `projectedMoisturePct` computed by this 0.5 %/day helper while the real harvest moisture uses calibrated per-crop rates plus rewetting. Two drydown models coexist under similar names, and the visible one is the crude one (F-14-02).

## Fix

Either delete `drydownMoisture` from the public preview and have the preview report `estimateHarvestMoisture`-style figures, or rename it to `previewFlatDrydownMoisture` and label the observation field `advisoryProjectedMoisturePct`. Keep one authority for field drydown, as `lat.md/crops.md` already requires for other duplicated calculators.
