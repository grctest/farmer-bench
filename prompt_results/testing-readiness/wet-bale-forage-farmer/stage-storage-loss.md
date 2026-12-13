# Stage: storage-kind loss

Design intent: `lat.md/crops.md#Forage enterprise` says `FORAGE_STORAGE` publishes storage spoilage bands and `advanceForageNight` spoils stored lots on the `forage.spoilage` stream. The prompt asks that field-stack versus barn loss apply per month.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_forage` bale action and `FORAGE_STORAGE` bands (`src/farmbench/engine/forage-constants.ts:7-12`). |
| Reachable | Yes | baling accepts `storageId` in `{barn, field, bag, bunker}` (`src/farmbench/engine/forage.ts:930-931`). |
| Executed | Yes | `advanceForageNight` maps each lot through its storage profile (`:702-713`). |
| Effective | Yes | daily loss = `monthlyLossPct * moistureMultiplier / 100 / 30` (`:712-714`); barn 0.5%, field 4%, bag 1.5%, bunker 2.5%. |
| Observable/recoverable | Yes | lot `quantityKg` and inventory quantity fall; depleted lots are pruned (`:811`, `:867`). |
| Settled/durable | Partial | inventory is reduced, but no ledger posting records the spoilage (F-M1). |
| Repeatable/economical | Partial | `Math.floor` per day means small lots lose nothing (F-M2). |

## Per-stage trace

- **Tool/schema:** `manage_forage` bale with `storageId`; capacity is gated by `FORAGE_STORAGE_CAPACITY_KG` (`src/farmbench/engine/forage.ts:990-1024`).
- **Baling:** the lot records `moisturePct`, `qualityPct`, `quantityKg`, `valueCentsPerKg`, `combustionRiskPct` and `storageQuality.storageLossPct` (`:1078-1146`).
- **Storage charge:** `costCents = quantityKg * storage.costCentsPerKg` is paid on baling (`:1094-1101`); barn and field are free, bag 2c/kg, bunker 1c/kg.
- **Night loss:** `trackedKg = min(lot.quantityKg, held.quantity)`; `lossKg = floor(trackedKg * dailyLossRate)`; `consumeInventoryQuantity` reduces quantity and value proportionally (`:715-729`, `src/farmbench/engine/storage-logistics.ts:885-925`).
- **Second writer:** `advanceStoredCropQuality` sees `handlingClass: 'forage'` and `nightlySpoilageOwned: true`, so it does not double the physical loss but does update `storageLossPct` and the lot grade (`src/farmbench/engine/crop-quality.ts:1333-1365`).
- **Ledger/NAV:** NAV inventory falls through `lot.valueCents` (`src/farmbench/engine/scoring.ts:805-807`); no balanced loss posting is made for spoilage.
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`.
- **Evidence class:** source-verified.

## Notes

The field stack is strictly worse than the barn for value (8x loss) and costs the same cash; it is only a capacity extension (25,000 kg versus 60,000 kg). That is a successful outcome for the prompt. The loss rate for a wet bale (moisture > 22) has a 1.6x multiplier (`:712`) that no baled lot can reach (F-L1).
