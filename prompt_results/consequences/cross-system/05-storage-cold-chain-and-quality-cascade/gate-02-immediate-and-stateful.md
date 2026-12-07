# Gate 02 — Immediate and stateful

The first effect of each failure changes a persisted field that a later gate reads.

| Failure | Persisted stamp | Later reader | Evidence |
|---|---|---|---|
| Wet grain | `InventoryLotState.wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct` | `grainNightShrinkLoss`, `ownMycotoxinRiskIndexForCoStorage` | source-verified `state/storage-state.ts:78-80`, `drying.ts:1144-1158` |
| Grain temperature/humidity | `grainTemperatureC`, `grainHumidityPct` | `lotBinTemperatureC`, dust-fire/spoilage gates | source-verified `state/storage-state.ts:82-84` |
| Milk | lot `scc`, `netPriceMultiplier`, `milkFatPct`, `milkProteinPct`; herd `pickupMisses`, tank temp | `milkGrade`, sale settlement | source-verified `state/storage-state.ts:188-197` |
| Egg provenance | `sourceHerdId` | food-safety lot block | source-verified `state/storage-state.ts:153` |
| Forage | `foragePriceFactor`, `storageQuality.moisturePct`, `storageQuality.storageId` | storage/spoilage settlement | source-verified `state/storage-state.ts:129,249-254` |
| Produce/flower | `storageQuality.storageLossPct`, `flowerQuality` | `advanceStoredCropQuality`, sale grade | source-verified `storage-state.ts:204-279` |
| Honey/fish | `lotHoldUntilTick`, pond health → lot grade | `apiarySaleBlocked`, `fishGrade` | source-verified `storage-state.ts:174`, `animal-enterprises.ts:1356` |

Caller labels cannot clear the stamp: `effectiveGradeForLot` reads persisted refusal, bruise,
chilling, moisture and DON before any caller grade (`drying.ts:992-1063`).

Verdict: **pass** (source-verified).
