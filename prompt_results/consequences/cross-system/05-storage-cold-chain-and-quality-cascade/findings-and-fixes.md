# Findings and fixes — storage, cold chain and quality cascade

## High

### F-05-01 — Fish health-derived grade has bounded buyer coverage (still open)

- Severity: High
- Location: `src/farmbench/engine/animal-enterprises.ts#fishGrade`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`
- Finding: Pond status and `fishGrade` are source-verified and observed via `src/farmbench/engine/observe-alerts.ts#fishPondStatus`, but only a partial sale-outlet reader applies the poor-health grade the way `src/farmbench/engine/drying.ts#effectiveGradeForLot` and `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` do for grain; one fish outlet seam remains helper-only, so degraded fish may price without a hard block.
- Fix: Wire `fishGrade` into each fish sale, processing and donation handler through `lotConsumptionBlock` keyed on persisted pond and lot ids, with idempotent refusal codes.
- Positive regression: harvest poor-health fish; assert grade drop, block code at every outlet, single removal and NAV.
- Negative regression: harvest healthy fish; assert premium grade sells with no block and replay posts nothing twice.

## Medium

### F-05-03 — Wet-forage combustion path prices refusal thinly (still open)

- Severity: Medium
- Location: `src/farmbench/engine/forage.ts#baleForage`, `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/forage.ts#forageAlerts`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState.foragePriceFactor`
- Finding: Spoilage and combustion risk are stamped and alerted, but the unsafe-forage-as-feed refusal versus priced-disposal seam is thinner than the grain drying-bill seam (`src/farmbench/engine/drying.ts#dryGrainLot`); one feed-diversion path reads the price factor without a hard consumption block.
- Fix: Route all feed-ration and feed-sale lots through `lotConsumptionBlock` on the unsafe flag and price disposal once via `src/farmbench/engine/waste-system.ts#chargeWasteDuty`.
- Positive regression: bale wet forage in a full stack; assert spoilage alert, feed refusal, single disposal charge and NAV.
- Negative regression: bale dry forage correctly; assert feed allowed with no alert and no charge.

## Resolved since prior audit

- F-05-02 honey taint-vs-hold wording — resolved. `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` and `src/farmbench/engine/apiary-quality.ts#honeyGrade` now separate taint-grade drift from `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` hold countdown, with `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` enforcing the hold at sale.
- F-05-04 flower cooler capacity vs unit-gate wording — resolved. `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` and `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` with `src/farmbench/engine/market-sale-paths.ts#NON_BUSHEL_LOT_CODE` emit distinct capacity, cooling and unit-block refusals.

## Verified as current (not findings)

- `src/farmbench/engine/drying.ts#safeStorageMoisture`, `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/bin-entry.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` with Night writers and buyer-gate readers.
- `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`, `src/farmbench/engine/dairy-operations.ts#milkGrade`, `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_SAFE_MAX_C`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
- `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop`, `src/farmbench/engine/crop-quality.ts#produceHoldingLoss`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/postharvest.ts#advancePostharvestNight`.
- `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick`.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`, `src/farmbench/engine/food-safety.ts#lotHoldActive`, `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`, `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs`, `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`.
