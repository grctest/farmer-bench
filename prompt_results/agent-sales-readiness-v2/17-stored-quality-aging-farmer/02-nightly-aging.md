# Stage 2 - Nightly aging: `advanceStoredCropQuality` and the agronomy Night call

**Question:** trace `advanceStoredCropQuality` and the `agronomy.ts` nightly call; does storage quality actually change each day?

## What works

- The call is live, not a dead helper. `createAgronomySystem` ([src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts)) runs `advanceStoredCropQuality` only on the Night phase and folds the result back into state:

  ```ts
  let inventory = context.completedClock.phase === 'night'
    ? advanceStoredCropQuality(state.inventory, context.completedClock, state.structures)
    : state.inventory;
  ...
  const withInventory = inventory === state.inventory ? wired : { ...wired, inventory };
  ```

  ([src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts), lines ~2194-2201 and ~2257-2258.)
- The agronomy system is part of the standard tick set: `standardSystemNames` lists `'agronomy'` and `createStandardSystems` pushes `createAgronomySystem(10, ...)` ([src/farmbench/engine/systems.ts#standardSystemNames](../../../src/farmbench/engine/systems.ts), [src/farmbench/engine/systems.ts#createStandardSystems](../../../src/farmbench/engine/systems.ts)). `runTick` asserts the assembled set matches the contract ([src/farmbench/engine/tick.ts#runTick](../../../src/farmbench/engine/tick.ts)).
- It mutates real lots: sugar-beet sucrose decay and tare rise, root rot, produce chilling, flower vase-life and grain/US-number regrading all write back `quantity`, `valueCents`, `grade` and `storageQuality.storageLossPct` ([src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), lines ~1264-1631). Zero-quantity lots are dropped at the end so the daily-totals invariant cannot fail.
- The storage-quality invariant validates the persisted record's types and date pair ([src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertStorageQuality](../../../src/farmbench/engine/state/invariants-sensing-marketing-water.ts)).

## What is broken

### F1 (High) - storability does not differentiate loss; the formula always saturates at 12%/month

The loss curve is:

```ts
const idealMonthlyLoss = clamp((1 - clamp(quality.storability, 0, 1)) * 30, 0.01, 0.12);
```

([src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), lines ~1453-1457.)

`(1 - storability) * 30` is in "percent points" units (0.2 * 30 = 6) while the clamp expects a fraction with a 0.12 ceiling. Every storability value <= 0.996 therefore clamps to 0.12 - twelve percent loss per month, regardless of whether storability is 0.3 or 0.99.

Deterministic probe (fixed inputs, `storedDay = 1`, 30 Night days):

| storability | monthly loss applied | quantity after 30 d (from 1,000 bu) |
| --- | --- | --- |
| 0.30 | 0.12 | 880 |
| 0.50 | 0.12 | 880 |
| 0.80 | 0.12 | 880 |
| 0.95 | 0.12 | 880 |
| 0.99 | 0.12 | 880 |
| 1.00 | 0.01 | 990 |

At 61 days a storability-0.8 corn lot went from 1,000 bu / 500,000 c to **774 bu / 387,200 c** (`storageLossPct = 0.2256`) in one Night sweep.

This is not a cosmetic calibration issue: it applies to every root and grain lot carrying a storability record, it makes the storability field (the one the docs describe as the persisted quality authority) inert, and at 12%/month a stored lot is ~78% consumed in a year (capped at 95%), which makes holding grain economically irrational and starves the drying/sale decision of any quality signal.

### F7 (Medium) - two Night writers shrink the same grain lot

The market Night pass also shrinks every grain/oilseed lot through `grainNightShrinkLoss` ([src/farmbench/engine/market-system.ts#createMarketSystem](../../../src/farmbench/engine/market-system.ts), shrink ~602-747, call at ~665). `advanceStoredCropQuality` runs first (scheduler and agronomy precede markets in [src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER](../../../src/farmbench/engine/tick.ts)) and shrinks storability grain; the market pass then shrinks the same lot again. The market code's own comment claims "the crop-quality sweep stays the single writer for lots with a storability record", but it only skips the `storageLossPct` persistence and the grade ladder, not the quantity loss ([src/farmbench/engine/market-system.ts#createMarketSystem](../../../src/farmbench/engine/market-system.ts), ~718-736). Probe: for the same prepped bin lot the market pass removed 1 bu on top of the sweep's 226 bu; in a wet bin the market share is much larger.

`lat.md/crops.md#Crop quality and rotation memory` calls `advanceStoredCropQuality` "the single nightly shrink writer ... regrades sugar-beet, root and grain lots in place". That is contradicted by the market pass above.

### Storability-gate: ordinary binned grain is never touched by this sweep

`advanceStoredCropQuality` returns early for grain unless `quality.storability !== undefined` ([src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), ~1365-1372). `storageQualityAtBinEntry` deliberately records no `storability` ([src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry](../../../src/farmbench/tools/registry/storage.ts), ~383-406), so grain stored through `store_grain` is aged by the market pass's `ageStoredGrainGradesNight`, not by this sweep. The doc's "grain lots" claim is only true for wet-harvest grain that already carries a storability record ([src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion](../../../src/farmbench/engine/crop-completion-harvest.ts), ~1582-1602; [src/farmbench/engine/crop-zone-commit.ts#harvestZone](../../../src/farmbench/engine/crop-zone-commit.ts), ~575-595).

## How to fix

1. **F1:** make the monthly loss a genuine fraction, e.g.

   ```ts
   const idealMonthlyLoss = clamp((1 - clamp(quality.storability, 0, 1)) * 0.3, 0.005, 0.12);
   ```

   or `0.12 * (1 - storability)`, and pin the band with a calibration constant (root 0.45-0.95 should span roughly 1-12%/month, not all hit 12%).
2. **F7:** in `createMarketSystem`, skip the quantity shrink for lots whose `storageQuality.storability !== undefined` (they already have an owning sweep), or remove the grain path from `advanceStoredCropQuality` and let the market pass own all grain. Pick one owner and delete the other.
3. Either set `storability` at `storageQualityAtBinEntry` from the crop handling profile so bin lots join one sweep, or update `lat.md/crops.md` to say the sweep covers only root, forage, produce and wet-harvest grain with a storability record.

**Evidence:** [src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts), [src/farmbench/engine/systems.ts#createStandardSystems](../../../src/farmbench/engine/systems.ts), [src/farmbench/engine/market-system.ts#createMarketSystem](../../../src/farmbench/engine/market-system.ts), [src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry](../../../src/farmbench/tools/registry/storage.ts).
