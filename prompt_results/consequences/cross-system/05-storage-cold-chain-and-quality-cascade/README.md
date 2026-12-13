# Consequence audit 05 — storage, cold chain and quality cascade

Audits how a product fails from intake through temperature, moisture, contamination and pest exposure, then regrades, is refused, distressed-sold and disposed of across milk, eggs, grain, forage, fruit, flowers and fish on the same persisted lot truth.

## Scope

The storage/cold-chain cascade is audited as a mechanism; enterprises and buyers are coupling paths. A storage profile, grade label or advisory readout without a nightly writer and a buyer gate is not an implemented cascade.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for long storage; `realism_v1` where zone moisture matters |

## Evidence classes

- **source-verified** — read in current `src/farmbench` source for this audit.
- **committed-artifact** — non-test `lat.md/` or repo tree.
- **historical** — prior `prompt_results/` text (read from git history); probe ids only.
- **runtime-probed** — none. Runtime was **not re-probed**.

## Overall verdict

**Partially functional.**

Every product path carries a persisted lot truth into a buyer gate: grain (`wetHoldingHours`, moisture, DON risk → `effectiveGradeForLot`), milk (tank temperature, SCC, hold), eggs (source herd, hold, unsound grade), forage (curing moisture, storage class, spoilage), produce (holding loss, graded shelf life), flowers (cooler capacity/spoilage, unit gates), honey (storage quality, hold), fish (pond status, grade, lien). Caller labels are discarded and echoed. The verdict is held down by a Medium divergence between the pre-sale storage readout and the sale gate for co-stored grain, and two Low readout divergences.

## Technical-support results

- Grain: [[src/farmbench/engine/state/storage-state.ts#InventoryLotState]], [[src/farmbench/engine/drying.ts#safeStorageMoisture]], [[src/farmbench/engine/drying.ts#wetBinSpoilageBu]], [[src/farmbench/engine/drying.ts#grainNightShrinkLoss]], [[src/farmbench/engine/drying.ts#mycotoxinRiskIndex]], [[src/farmbench/engine/drying.ts#effectiveGradeForLot]], [[src/farmbench/engine/drying.ts#clearWetClockIfDry]], [[src/farmbench/engine/storage-logistics.ts#storageAirForDay]].
- Milk: [[src/farmbench/engine/dairy-operations.ts#dairyTankTick]], [[src/farmbench/engine/dairy-operations.ts#tankDumpNotice]], [[src/farmbench/engine/dairy-operations.ts#milkGrade]], `TANK_TEMP_SAFE_MAX_C`, `milkSccDiscountFactor`.
- Eggs: `InventoryLotState.sourceHerdId`, `HerdState.productUnitsByProductId`, [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- Forage: [[src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE]], `FORAGE_STORAGE_CAPACITY_KG`, [[src/farmbench/engine/forage.ts#advanceForageNight]], [[src/farmbench/engine/forage.ts#baleForage]], [[src/farmbench/engine/forage.ts#forageAlerts]].
- Produce: [[src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop]], [[src/farmbench/engine/crop-quality.ts#produceHoldingLoss]], [[src/farmbench/engine/postharvest.ts#postharvestProduceGrade]], [[src/farmbench/engine/postharvest.ts#processHarvestLot]], [[src/farmbench/engine/postharvest.ts#advancePostharvestNight]], `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`.
- Flowers: [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor]], [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate]], [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate]], [[src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock]].
- Honey: [[src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage]], [[src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality]], [[src/farmbench/engine/apiary-quality.ts#honeyGrade]], [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]].
- Fish: [[src/farmbench/engine/animal-enterprises.ts#fishPondStatus]], [[src/farmbench/engine/animal-enterprises.ts#fishGrade]], [[src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice]], [[src/farmbench/engine/lender.ts#fishLienSaleGuard]].
- Cross-outlet: [[src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock]], `UNSOUND_LOT_GRADES`, [[src/farmbench/engine/food-safety.ts#lotHoldActive]], [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]], [[src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade]], [[src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents]].

## Economic result

- Drying fees, energy, elevator discounts, processor milk price, flower cooler costs and disposal duties post through [[src/farmbench/engine/ledger.ts#postLedgerEntry]], and NAV ([[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]]) reads the same degraded lot values.
- Distressed sales settle at the discounted persisted grade; no audited path restores premium by label.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout (committed-artifact).
- Seeds 2/3, 730 days and `realism_v1` zone moisture were reasoned from source; no replay was executed.
- No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.
- The older run in this folder was read from git history as historical evidence and replaced; its findings were re-verified in current source.
