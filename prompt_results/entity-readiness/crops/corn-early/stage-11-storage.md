# Stage 11 - Storage: ideal conditions, rot by condition, spoilage to price

## Verdict

**Fully functional.** `corn_early` resolves to the corn grain-handling profile at the drying, storage and sale decisions; drying, aeration, wet-holding, bin mixing, heating, mycotoxin and Night decay all run and feed the settled price.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Profile resolution | `grainHandlingProfileIdFor` maps `corn_early` -> `corn`; the harvest caller resolves `profile.crop_id === 'corn'` for a corn_early crop | `src/farmbench/engine/drying.ts` (lines 414-420), `src/farmbench/engine/crop-completion-harvest.ts` (line 514) | source-verified |
| Safe storage | 13-15% moisture, 56 lb/bu, 22% severe, 1.3-1.4c/pt shrink, 4-8c/pt drying (corn profile) | `src/farmbench/catalog/data/grain-handling.json`, `src/farmbench/engine/drying.ts#safeStorageMoisture` | source-verified |
| Drying/aeration | Dryer batch planning and fuel, equilibrium moisture; drying conserves dry matter, heat damage above limit | `drying.ts#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons`, `#aerationEquilibriumMoisturePct` | source-verified |
| Night decay | Stored quality advances at Night with structures; grade/loss updated | `src/farmbench/engine/agronomy.ts#advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | source-verified |
| Wet holding | Holding clock advances by elapsed hours | `src/farmbench/engine/market-system.ts#advanceWetHoldingClocks` | source-verified |
| Mixing/heating/mycotoxin | Moisture-spread mixing spread, silo heating risk, mycotoxin index | `drying.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#mycotoxinRiskIndex`, `src/farmbench/engine/storage-logistics.ts#binMixingDecision` | source-verified |
| Capacity | Bin capacity checked before storing | `src/farmbench/engine/crop-completion-harvest.ts#storageCapacityAvailable` | source-verified |
| Spoilage to price | Lot moisture/grade/damage consumed at every outlet | `settledLotPriceCents`, `elevator.ts#buildSettlementTicket` | source-verified |

## Trace

Because the hybrid has no grain-handling profile of its own, the correctness of the alias is the whole stage: both the drying decision and the harvest settlement resolve to `corn`, so the hybrid is docked by the corn gates (13-15% safe, 22% severe) rather than a missing-profile default. Night rot then updates the lot and the sale price reads it. No gap found in this alias.

## Findings

None specific to this stage.
