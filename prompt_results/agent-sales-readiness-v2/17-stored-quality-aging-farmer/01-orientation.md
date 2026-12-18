# Stage 1 - Orientation: what the agent can see before it decides

**Question:** does `buildObservation` show stored days, current grade and expected degradation before the agent decides whether to dry or sell?

## What the stage needs

An agent choosing between "sell now", "hold", "dry" needs three numbers per stored grain lot: days already stored, the grade ladder position now, and the projected grade/price at a future sale day. Without them the only rational policy is to sell immediately, and the storage-quality edge cannot be planned.

## What works

- `buildObservation` publishes the storage and sales slices: `Observation.storage?: StorageObservation` and `Observation.sales?: SalesObservation` ([src/farmbench/engine/observe.ts#Observation](../../../src/farmbench/engine/observe.ts)) with `storageView` wired at the observation assembly site ([src/farmbench/engine/observe-views.ts#buildObservation slices](../../../src/farmbench/engine/observe-views.ts)).
- Current grade is visible: `StorageObservation.lots[].grade` ([src/farmbench/engine/observe.ts#StorageObservation](../../../src/farmbench/engine/observe.ts)) and `SaleableLotObservation.grade` plus the engine quote fields `basePriceCentsPerUnit`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, `spotQuoteSource` ([src/farmbench/engine/observe.ts#SaleableLotObservation](../../../src/farmbench/engine/observe.ts), populated in [src/farmbench/engine/observe-views.ts#buildSalesObservationSlices](../../../src/farmbench/engine/observe-views.ts)).
- Wet/heat risk is visible for grain: `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `siloHeatingRisk` from `grainStorageRiskReadout` ([src/farmbench/engine/drying.ts#grainStorageRiskReadout](../../../src/farmbench/engine/drying.ts), projected by [src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts)).
- Root/produce lots get holding-window fields: `elapsedHoldingDays`, `holdingWindowDays`, `holdingWindowExceeded`, `storability`, `curingDays`, `storageLossPct` ([src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts)).

## What is broken or missing

### F5 - grain has no stored-days, storability or projected-grade readout

`StorageObservation.lots` declares `storability`, `storageLossPct` and `elapsedHoldingDays`, but the projection only fills them for root and produce lots ([src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts), lines ~174-261). For a grain lot the same row carries grade and risk but **no `storedDay`, no elapsed days, no storability, no projected grade**.

The dedicated read tool has the same hole: `get_storage_status` ([src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts)) builds `grainLots` from `preSaleStorageRiskView` only and `rootLots` with `storedYearIndex`/`storedDay`/`storability` for root-weight units only ([src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts), grain ~277-302, root ~303-341).

The advisory sale overlay computes `elapsedDays` but only projects potato cellar rot and barley germination decay; it returns no grain grade projection ([src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay](../../../src/farmbench/engine/crop-quality.ts), lines ~2453-2530). Its output is explicitly `advisoryOnly: true`.

Live-caller chain for the gap: `advanceStoredCropQuality` and `ageStoredGrainGradesNight` both read `storageQuality.storedDay`/`storedYearIndex` every Night (see [02-nightly-aging.md](./02-nightly-aging.md)), so the engine already owns the clock; it is simply never projected to the agent.

### Minor - the storage lot row points at the wrong enabling tool once grain is at risk

For a grain lot the `enablingTool` is `manage_storage` only when `siloHeatingRisk`, `sell_spot` when `sampleGradeSuspected`, else `store_grain` ([src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts)). A lot that is silently aging toward US No. 3 has no heating and no sample suspicion, so the row points at `store_grain` - the tool that stores more, not the one that dries or sells.

## How to fix

1. In `grainStorageView`, for `!rootLot && !produceLot && !flowerLot`, add:

   ```ts
   storedDays: lot.storageQuality?.storedDay === undefined ? null
     : state.clock.yearIndex * 365 + state.clock.day
       - ((lot.storageQuality.storedYearIndex ?? state.clock.yearIndex) * 365
          + lot.storageQuality.storedDay),
   storability: lot.storageQuality?.storability ?? null,
   storageLossPct: lot.storageQuality?.storageLossPct ?? 0,
   projectedGrade30d: grainGradeAfterStorageDays(lot.grade, storedDays + 30,
     isStorageSensitiveCrop(lot.productId)),
   daysToNextGrade: nextGradeThreshold(storedDays,
     isStorageSensitiveCrop(lot.productId)) - storedDays,
   ```

   with a small `nextGradeThreshold` that returns the 60/120/240 (or 40/80/160 when sensitive) ladder boundary. `enablingTool` should become `manage_storage` when `daysToNextGrade <= 14`, `sell_spot` when the grade is already below the harvest grade, else `store_grain`.
2. Mirror the same fields in `get_storage_status`'s `grainLots` rows so the tool read and the observation agree.
3. Extend `cropQualitySaleOverlay` for grain with `projectedGradeAtSale` from the same ladder so the sales slice stops being a partial advisory.

**Evidence:** [src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts), [src/farmbench/engine/observe.ts#StorageObservation](../../../src/farmbench/engine/observe.ts), [src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts), [src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay](../../../src/farmbench/engine/crop-quality.ts). Docs: `lat.md/crops.md#Crop quality and rotation memory` and `lat.md/crop-operations.md#Quality grading` describe stored lots aging nightly; neither promises the projection, and the code confirms it is absent.
