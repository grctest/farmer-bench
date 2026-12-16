# Consequence audit 05 - storage, cold chain and quality cascade

## Scope
How a product fails from intake through temperature, moisture, contamination and pest exposure, then regrades, is refused, is distressed-sold and is disposed of. Covered products: milk, eggs, grain, forage, fruit/produce, flowers, honey and fish, all read through the same persisted lot truth.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for long storage). Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Fully functional (source-verified)
Every sampled product line carries one persisted truth from intake to an outlet: grain (`src/farmbench/engine/drying.ts#effectiveGradeForLot`, `wetHoldingHours`, `mycotoxinRiskIndex`), milk (`src/farmbench/engine/dairy-operations.ts#milkOutletBlock`, `#dairyTankTick`), eggs (`src/farmbench/engine/food-safety.ts#eggLotContaminationShare`), forage (`src/farmbench/engine/forage.ts#advanceForageNight`), produce (`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`), flowers (`src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`), honey (`src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`), fish (`src/farmbench/engine/animal-enterprises.ts#fishGrade`, `#fishLotConsumptionBlock`). Grade/hold truth is shared by cash, donation, feed, salvage, insurance and collateral through `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`.

No Critical or High finding. Two Low parity notes remain.

## Technical-support result
Sound in the sampled paths.

## Economic result
Sound: degraded lots are priced or refused, not relabelled premium.

## Coverage caveats
Product-by-product sampling; no runtime replay.
