# Gate 4 - Propagating

**Gate verdict: Partial** - degradation reaches real downstream ids for every product, but two outlets receive only the persisted lot grade and not the sale-derived effective grade, and pest contamination does not propagate past the haul gate.

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Propagation trace

| Product | Degradation origin | Spread target (real id) | Mechanism | Receiver reads the degraded truth? | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Grain / oilseed | Wet lot in a bin | Co-stored lots in the same `storageStructureId` | Night stamps mates' risk indexes; `effectiveGradeForLot` adds a capped uplift | Yes, capped at 25 points | `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight`; `#coStoredMycotoxinRisk` | source-verified |
| Grain / oilseed | Regraded lot | Elevator settlement ticket | `effectiveGradeForLot`, DON, moisture, bin-mixing spread, inspection reveal, grade haircut | Yes | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`settle_elevator`), `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage` | source-verified |
| Grain / oilseed | Regraded lot | Donation / neighbour / insurance / salvage / collateral | Shared hold/grade/refusal gate over the persisted `lot.grade` | Partially: persisted grade yes, `effectiveGradeForLot` no | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | source-verified |
| Grain / oilseed | Pest-contaminated lot | Next outlet | Only `crop-haul` reads `pestContaminated` | No at donation, direct sale, processing, insurance/salvage/collateral | `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`; sole caller `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` | source-verified |
| Milk | Warm/high-SCC tank | Processor and every alternate outlet | One `milkOutletBlock` call per outlet, dump share and SCC from herd state | Yes | `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Milk | Mastitis/withdrawal | Finished dairy good | `finishedGoodSaleGate` and lot `sourceHerdId`/origin chain | Yes | `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` | source-verified |
| Eggs | Stale/contaminated lot | Direct buyer / food bank | `lotConsumptionBlock` on grade/quarantine/contamination; source herd origin retained | Yes for persisted grade; caller grade no | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`; `src/farmbench/engine/community.ts#donationOutletDecision` | source-verified |
| Forage | Wet bale | Ration | Feed-hazard probe reads moisture > 18 and `storageLossPct > 0.1` | Priced as health penalty, not refused | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` lines 1426-1483 | source-verified |
| Forage | Wet bale | Forage sale / waste | `forageLotSaleBlockReason` refuses; waste Night charges disposal | Yes at sale and waste; not at feed | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason`; `src/farmbench/engine/waste-system.ts` unsafe-forage loop | source-verified |
| Produce / root | Overheld lot | Graded lot, wash/pack, donation | `storageLossPct`/chilling cap the post-harvest grade; `gradedLotSaleGate` reads the dated shelf life | Yes | `src/farmbench/engine/postharvest.ts#processHarvestLot`; `#advancePostharvestNight` | source-verified |
| Flowers | Uncooled/failed cooler | Cooler gate at cut, hold, sale; vase-life decay | `flowerCoolingGate`, `flowerCoolerSpoilageFactor`, florist grade | Yes | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Honey | Warm/humid storage, smoke, residue | Every honey outlet and apiary buyer standing | `apiarySaleBlocked`, worst-of honey grade, buyer channel gate | Yes | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | source-verified |
| Fish | Poor pond health | Harvested fish lot, sole fish outlet, lien holder | Lot `grade` and `sourcePondId`; `FISH_GRADE_MULTIPLIER`; `fishLienSaleGuard` over all fish lots | Yes | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`; `#sellFish`; `src/farmbench/engine/lender.ts#fishLienSaleGuard` | source-verified |

## Propagation analysis

- **Real ids, not strings.** Co-storage uses `storageStructureId` and lot ids; milk uses `herd.tankMachineId` and herd ids; eggs carry `origin.herdId`; forage links `ForageLotRecord.inventoryLotId`; flowers link `storageStructureId` to the cooler; honey links `colony.id`; fish links `sourcePondId`.
- **Two-grade problem (cross-outlet).** `effectiveGradeForLot` is the single sale-grade gate at spot, elevator, direct and limit-order paths, but the shared consumption gate (`sharedOutletLotBlock` -> `lotGradeHoldQuarantineBlock`) reads only `lot.grade`. A wet lot with a persisted `US No. 1` grade but a mycotoxin index above 50 is graded `sample` at the elevator yet passes the donation/neighbour/insurance gate as `US No. 1`. The lot truth is not fully shared (finding F-05-10).
- **Pest truth stops at the haul.** `storagePestBuyerGate` has exactly one caller, `applyHaulWorkOrder`. Since `sell_forage`, `donate`, `sell_direct` and the insurance/salvage outlets do not call it, a `pestContaminated` lot can leave through a non-haul outlet (F-05-03).
- **Feed is a soft receiver.** A combustion-risk bale is refused at the forage sale but only penalised when fed (F-05-06).
- **Dryer and cooler.** The dryer reads the lot's persisted moisture (`dryGrainLot`), so a wet lot prices a larger drying job; the flower cooler is a structure, so its condition - not the lot - drives spoilage. There is no produce cooler structure whose condition drives produce loss; `hold_produce` writes the reading instead.

## Positive and negative propagation regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Wet lot and dry lot share a bin; one Night | The dry mate's `coStoredMateRiskIndexes` becomes non-empty and its `effectiveGradeForLot` risk rises but never exceeds the wet lot's |
| N1 | Move the wet lot to its own bin (paid `move`) | Mate indexes clear; no contagion uplift; one 500 c isolation posting |
| P2 | Warm milk tank | `sell_product` for processor and for donation both refuse through `milkOutletBlock` |
| N2 | Cool tank | Both outlets allow |
| P3 | Pest-contaminated grain lot | `donate` must refuse `PEST_CONTAMINATED_LOT` (currently fails - F-05-03) |
| N3 | Baited (clean) grain lot | `donate` succeeds |
| P4 | Regraded grain lot donated | Donation must refuse or disclose the same `sample` grade (currently passes - F-05-10) |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | This gate, propagation table |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
