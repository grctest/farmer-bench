# Stage 11 - Storage: ideal conditions, rot by condition, spoilage to price

## Verdict

**Fully functional.** Drying, aeration, bin prep/baiting, wet-holding clocks, bin mixing, heating risk, mycotoxin and Night quality decay are all implemented, run at Night, persist on lots and feed the settled sale price.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Safe storage | Corn safe-storage band 13-15% moisture, 56 lb/bu, ideal harvest 15-20% | `src/farmbench/catalog/data/grain-handling.json`, `src/farmbench/engine/drying.ts#safeStorageMoisture` (used by the storage tool at 1280 and 2263) | source-verified |
| Drying | Dryer batch planning burns propane per bushel per moisture point; drying conserves dry matter and stamps heat damage above the temperature limit | `src/farmbench/engine/drying.ts#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons`, `src/farmbench/engine/automation-effects.ts` (line 584) | source-verified |
| Aeration | Equilibrium moisture from ambient air is computed for aeration decisions | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (line 2186) | source-verified |
| Night decay | At Night the agronomy tick runs stored-crop quality over all inventory with the structures: grade, loss and moisture progress | `src/farmbench/engine/agronomy.ts#advanceStoredCropQuality` (line 2150), `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | source-verified |
| Wet holding | Wet lots have a holding clock advanced by elapsed hours in the market system | `src/farmbench/engine/market-system.ts#advanceWetHoldingClocks` (line 531) | source-verified |
| Bin mixing | Mixing lots more than the moisture spread threshold spreads spoilage | `src/farmbench/engine/drying.ts#binMixingSpoilageShare` (line 647), `src/farmbench/engine/storage-logistics.ts#binMixingDecision` | source-verified |
| Heating | Silo heating risk fires above roughly 20% moisture and 20 C. | `src/farmbench/engine/drying.ts#siloHeatingRisk` (line 1734) | source-verified |
| Mycotoxin | Mycotoxin risk index from moisture/temperature feeds sample-grade risk at bin entry | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/bin-entry.ts` (line 169) | source-verified |
| Capacity | Storage capacity is checked before a lot is binned | `src/farmbench/engine/crop-completion-harvest.ts#storageCapacityAvailable` (line 468) | source-verified |
| Spoilage to price | Lot moisture, grade and damage are consumed by `settledLotPriceCents`/the settlement ticket at every outlet | `settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |

## Trace

Storage is a second production system: a wet, warm, mixed lot loses grade and bushels every Night, while a dry, cool, prepped bin holds. The chain is complete from bin entry (capacity, prep/bait freshness, mycotoxin risk) through Night decay (grade, loss, heating) to sale (grade and moisture dock). The agent can see the state (storage readouts) and has paid remedies (drying, aeration, prep, baiting).

## Findings

None specific to this stage.
