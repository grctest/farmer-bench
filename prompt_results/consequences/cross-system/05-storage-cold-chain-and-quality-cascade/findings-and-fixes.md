# Findings and fixes — storage, cold chain and quality cascade

## Critical

None verified source-only.

## High

### F-05-01 — Fish health-derived grade has bounded buyer coverage

- Severity: High
- Finding: `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#fishGrade`, and `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` exist, but no verified live reader applies the poor-health fish grade at every sale outlet the way `src/farmbench/engine/drying.ts#effectiveGradeForLot` and `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` do for grain; one fish outlet seam is helper-only.
- Fix: Wire `fishGrade` into each fish sale/processing/donation handler through `lotConsumptionBlock` (or an explicit fish-grade gate), keyed on persisted pond/lot ids, with idempotent refusal.
- Positive regression: harvest poor-health fish; grade drops, every outlet discounts/refuses; assert lot grade, block code, single removal, NAV.
- Negative regression: harvest healthy fish; premium grade sells; no block; retry posts nothing twice.

## Medium

### F-05-02 — Honey smoke-taint drift vs hold-active wording overlaps

- Severity: Medium
- Finding: `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` and `src/farmbench/engine/apiary-quality.ts#honeyGrade` drift quality while `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` and `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` enforce clock holds; alert wording conflates taint downgrade with hold clearance, risking premature sale attempts.
- Fix: Separate `apiaryStorageQuality` taint-grade readout from `honeyLotHoldUntilTick` hold countdown in observation (`src/farmbench/engine/observe.ts#buildObservation`) with distinct ids and enabling tools.
- Positive regression: hold honey inside withdrawal; blocked with hold id and ticks; after expiry with taint, downgraded but sellable; assert both fields.
- Negative regression: clean honey stored correctly; no block, premium grade; no spurious hold.

### F-05-03 — Wet-forage combustion path prices refusal thinly

- Severity: Medium
- Finding: `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, `src/farmbench/engine/forage.ts#baleForage`, `src/farmbench/engine/forage.ts#advanceForageNight`, and `src/farmbench/engine/forage.ts#forageAlerts` stamp spoilage/combustion risk, but the unsafe-forage-as-feed refusal vs priced-disposal seam is thinner than the grain drying bill seam (`src/farmbench/engine/drying.ts#dryGrainLot`); one feed-diversion path reads the price factor without a hard block.
- Fix: Route all feed-ration and feed-sale lots through `lotConsumptionBlock` on the forage price-factor/unsafe flag, and price disposal via the waste path with a single charge.
- Positive regression: bale wet forage in a full stack; spoilage/combustion alert, feed refusal, priced disposal; assert block, charge, NAV.
- Negative regression: bale dry forage correctly; no alert, feed allowed; no charge.

## Low

### F-05-04 — Flower cooler capacity vs unit-gate documentation gap

- Severity: Low
- Finding: `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, and `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` are wired, but cooler-capacity vs bunch-unit refusal messages share a code path; agent guidance on which gate fired is thin.
- Fix: Emit distinct notice ids for capacity vs cooling vs unit-block in storage/market handlers.
- Positive regression: overfill cooler with bunches; capacity notice fires; bushel-routing returns NON_BUSHEL_LOT; assert both codes.
- Negative regression: cooled bunches within capacity sell via florist; no block.

## Verified as current (not findings)

- `src/farmbench/engine/drying.ts#safeStorageMoisture`, `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/drying.ts#dryGrainLot`, and `src/farmbench/engine/drying.ts#aerateGrainLot` form a wired grain cascade with buyer readers.
- `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`, `src/farmbench/engine/dairy-operations.ts#milkGrade`, and `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_SAFE_MAX_C` wire tank, dump, and grade with Night and alert callers.
- `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop`, `src/farmbench/engine/crop-quality.ts#produceHoldingLoss`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, and `src/farmbench/engine/postharvest.ts#advancePostharvestNight` wire produce regrade and shrink.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents`, and `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` enforce one lot truth at settlement.
