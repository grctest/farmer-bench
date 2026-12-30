# 02 — Grade formation

## What the persona needs

The agent must know how a harvest or storage event writes `grade` onto the lot and be able to read the same grade back before pricing a sale.

## Docs intent

- [[crops#Crops and soil#Harvest grading and settlement]]: `harvestGrade`, `harvestToInventory` and `harvestQualityOverlay` turn a mature stand into a graded lot.
- [[crops#Crops and soil#Crop quality and rotation memory]]: stored lots age and regrade in place through `advanceStoredCropQuality`.
- [[events-markets#Markets and prices]]: `sell_spot` settles the explicitly graded lot by id.

## Source trace

- `harvestGrade` in [harvest.ts:280](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:280): `>15.5%` moisture → `high moisture`; `<54 lb/bu` test weight → `light test weight`; `>=58` → `US No. 1`; otherwise `US No. 2`.
- `harvestToInventory` in [harvest.ts:828](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:828) is the single lot-mint choke point; it stamps the grade and provenance on the lot.
- Harvest completion combines sources with `worstGrade` (cracked/malting/combined/sprout/quality/harvest grade) in [crop-completion-harvest.ts:1525-1550](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:1525).
- The zoned harvest path builds its own grade/dock in [crop-zones.ts:1438-1470](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:1438).
- Readback: `readGrainLotQuality` feeds `saleableLots` ([observe-views.ts:1619](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1619)); `effectiveGradeForLot` in [drying.ts:1474](/workspace/farmer-bench/src/farmbench/engine/drying.ts:1474) re-derives the worst grade at every outlet; `spotQuoteForLot` calls it before pricing.
- Storage aging: `advanceStoredCropQuality` in [crop-quality.ts:1319](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:1319) calls `grainGradeAfterStorageDays` once `storageQuality.storability` is present.

## Fixed-seed runtime evidence (`--seed 1`)

- Probe `grade-formation`: `harvestGrade(12,60)="US No. 1"`, `(12,56)="US No. 2"`, `(12,52)="light test weight"`, `(17.5,60)="high moisture"`.
- Probe `get_inventory` returned the raw inventory array; the graded lots were readable there. `get_observation` read the same `grade` into `saleableLots` when the lot fit the 4-row slice (see [01-orientation.md](01-orientation.md)).
- Probe `short-year`: a stored US No. 1 corn lot with `storability: 1` was aged by `advanceStoredCropQuality` to **US No. 2 at 60 days** and **US No. 3 at 120 days**; the grade is persisted on the lot (`SHORT_YEAR` output).
- Real harvest path: `worstGrade` + `harvestToInventory` is source-traced; the slow full-season dispatcher loop did not complete (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md)).

## What works

- Grade is written once at the `harvestToInventory` choke point, persisted on the lot and re-read by `effectiveGradeForLot`, `spotQuoteForLot` and observation.
- Stored grain ages and regrades in place, and the regraded label reaches settlement because `spotQuoteForLot` recomputes `effectiveGradeForLot` from persisted state.

## What is broken or missing for an agent

1. **The zoned harvest path hard-codes divergent grade docks (Medium).** [crop-zones.ts:1442-1470](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:1442) maps `sample` to `0.12` and `high moisture` to `0.06`, while the canonical table has `0.15` and `0.12`. Because that value becomes the lot's `valueCents` and `settledLotPriceCents` pays the **lower** of lot value and grade-adjusted quote, a high market quote can let the wrong book value cap the haircut at 12%/6% instead of the published rate.
2. **Drying regrades high-moisture corn only to US No. 2 (Medium).** `grainGradeAfterDrying` documents “dried inside the safe band reaches US No. 1”, but the only caller that passes the crop safe-max is sorghum ([storage.ts:1408-1412](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1408)). The regrade probe confirms 17.5% corn dried to 14% becomes `US No. 2` (451c), not `US No. 1` (460c).
3. **The observation truncation hides harvested lots (High).** Same root cause as [01-orientation.md](01-orientation.md): a fresh grain lot is not visible in `get_observation` unless it sorts in the first four ids.

## Fixes

- In [crop-zones.ts:1442](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:1442), delete the `sample`/`high moisture` special cases and use `GRADE_DISCOUNTS[grade ?? ''] ?? DEFAULT_GRADE_DISCOUNT` so the zone book value agrees with the canonical table.
- In [storage.ts:1408](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1408), pass `grainMoistureBandsForCrop(lot.productId).safeMaxPct` for every grain/oilseed crop, not only sorghum.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **grade formation works; one divergent zoned dock and one narrow drying-regrade rule need repair.**

