# Stage 4 - Drying: does the agent burn fuel to hit target moisture?

## What works (source-verified)

- `manage_storage action=dry_batch` resolves the persisted dryer (`resolveDryer`), refuses an
  out-of-service dryer (`DRYER_BROKEN`), caps the batch by `capacityBuPerHour x availableHours`,
  plans the batch with `planDryerBatch`, burns metered fuel, and posts the fuel cost
  (`src/farmbench/tools/registry/storage.ts` `dry_batch` handler,
  `src/farmbench/engine/drying.ts#planDryerBatch`).
- `estimateDrying` computes shrink-preserving output bushels, moisture points removed, drying
  hours, fuel gallons and cost; `dryerBatchFuelGallons` is the one metered formula
  (`quantityBu * points * gallonsPerBuPerPoint`)
  (`src/farmbench/engine/drying.ts#estimateDrying`, `#dryerBatchFuelGallons`).
- Caller overrides (`capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`,
  `exposureHours`) are ignored and echoed; the persisted dryer is the authority.
- Dried lots are repriced on moisture and grade, and the wet clock clears at safe moisture.

## What is broken or missing

- `estimateDrying` uses `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` while the tool uses the persisted
  dryer's capacity, so the engine estimate and the actual batch can disagree.
- Drying fuel is assumed from a fixed rate per bushel-point (`DRYER_FUEL_GALLONS_PER_BU_PER_POINT`)
  rather than from an energy balance on the moisture removed.
- There is no weather linkage in the dryer path - deliberately, but it means "use aeration instead
  of fuel" is only an implicit tradeoff, not a quoted comparison.

## How to fix

1. Have `estimateDrying` accept the resolved dryer capacity (or read the same `resolveDryer`).
2. Quote the aeration-vs-drying cost comparison for the current lot and weather so the agent can
   choose the cheaper path.
3. Publish an energy-based fuel curve or a calibration source for the fixed rate.
