# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

## What the source does

- **Safe band**: `grain-handling.json` sets winter wheat harvest 18–23%, ideal
  12–13.5%, safe storage 12–13.5%, `elevator_drying_gate_pct` 13.5 and severe
  gate 16. `drying.ts#safeStorageMoisture` enforces the crop profile.
- **Drying**: `drying.ts#estimateDrying` conserves dry matter
  (`output = qty × (100−m)/(100−target)`), `planDryerBatch` sizes a batch with
  `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` × 10 h = 5,000 bu cap, and
  `dryerBatchFuelGallons`/`DRYER_FUEL_GALLONS_PER_BU_PER_POINT` charge fuel.
  `maxDryingAirTempCForCrop` bounds heat; `grainGradeAfterDrying` regrades a
  dried lot to US No. 1 inside the safe band.
- **Aeration**: `drying.ts#aerationEquilibriumMoisturePct` computes the
  equilibrium target; `aerateGrainLot` resolves air from state and caps fan
  hours/day; `validAerationEquilibriumPct`/`expireAerationEquilibria` ignore or
  retire stale stamps.
- **Night rot**: `market-system.ts` runs `advanceWetHoldingClocks` (wet holding
  countdown), `siloHeatingRisk` (above ~20% moisture and ~20 °C for a day),
  `grainNightShrinkLoss` (which calls `binMixingSpoilageShare` and
  `binSpoilageLossBu`), and `mycotoxinRiskIndex` / `effectiveGradeForLot` which
  makes a damp, warm lot sample at every outlet. `crop-quality.ts` runs
  `advanceStoredCropQuality` and `grainGradeAfterStorageDays` (storage-sensitive
  lots age 1.5× faster; US No. 1 → sample at effective day 240).
- **Bins**: prep/bait multipliers (`BIN_PREP_MULTIPLIER_PREPPED` 0.6 / baited
  0.45 / 1.0), `binMixingSpoilageShare` for moisture spread >2 pts,
  `storageCapacityAvailable`, pest growth/`baitStoragePests`, and the bin-entry
  safety gate `drying.ts#binEntryAllowed` / `infrastructure-assets.ts#authorizeStorageEntry`
  (does not allow free entry).
- **Price coupling**: all storage state persists on the lot and every sale
  consults it through `settledLotPriceCents`.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Safe band 12–13.5 / severe 16 | `catalog/data/grain-handling.json`, `drying.ts#safeStorageMoisture` | source-verified |
| Dry-matter-conserving drying + batch cap | `drying.ts#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons` | source-verified |
| Aeration equilibrium + expire | `drying.ts#aerationEquilibriumMoisturePct`, `storage-logistics.ts` | source-verified |
| Night rot / shrink / heating / mixing | `storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#binSpoilageLossBu`; `drying.ts#grainNightShrinkLoss`; `market-system.ts` | source-verified |
| Mycotoxin and grade aging | `drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot`; `crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays` | source-verified |
| Bin-entry safety gate | `drying.ts#binEntryAllowed`, `infrastructure-assets.ts#authorizeStorageEntry` | source-verified |
| Spoilage reaches price | `market-sale-paths.ts#settledLotPriceCents` | source-verified |

## Findings

No new finding. Storage-sensitivity mirror for `winter_wheat` is consistent.

## Regression scenarios

- Positive: drying 22% wheat to 13% charges fuel and regrades to US No. 1; a
  prepped/baited bin slows spoilage; a wet lot stored warm trips
  `siloHeatingRisk` and `mycotoxinRiskIndex`.
- Negative: an aeration stamp whose moisture/temperature no longer matches is
  ignored; a wet lot above the severe gate cannot be sold as US No. 1; a bin
  entry without authorization is refused.

