# Gate 4 — Propagating

**Gate verdict: PASS for lot-to-lot and structure-to-lot propagation; entry/cleanup propagation is partial.**

## Propagation paths (source-verified)

| From | To | Mechanism | Source |
|---|---|---|---|
| Wet/hot lot | Same bin | Wet-holding clock, heating risk, mixing spread, dust | [[src/farmbench/engine/market-system.ts#createMarketSystem]] |
| Wet lot | Co-stored mates | `applyCoStoredRiskIndexesNight` → mycotoxin risk uplift; isolation cost | [[src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight]] |
| Mixed moisture | Resident lots | `binMixingSpreadPct` → spoilage share and settlement grade | [[src/farmbench/engine/storage-logistics.ts#binMixingDecision]] |
| Failed `grain_bin`/`silo` | Held lots | `failedStorageSpoilageFactor` multiplies Night spoilage; `store_grain` refuses new lots | same |
| Dust load | Structure/lots/workers | Refusal at entry; explosion damages structure and lots; liability to payables; safety incident | [[src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion]] |
| Pest population | Lots | Buyer gate at sale; spread notice | [[src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate]] |
| Overflow / staging | Open air | Unstored lots with moisture degrade by open-air exposure | [[src/farmbench/engine/drying.ts#openAirExposureLossBu]] |
| Explosion cleanup | Structure | **not propagated**: `cleanStorageStructure` uncalled | [[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]] |
| Broken dryer | Drying capacity | **not propagated**: service/derate uncalled | [[src/farmbench/engine/infrastructure-assets.ts#serviceDryer]] |

## Evidence

Source-verified. No runtime probe.
