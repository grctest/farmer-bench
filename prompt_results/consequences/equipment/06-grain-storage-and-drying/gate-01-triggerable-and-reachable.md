# Gate 1 — Triggerable and reachable

Verdict: **Pass (mostly)**. Every storage/drying failure class has a public tool or Night path except dust-entry binding and dryer service (see Gate 7).

| Failure class | Public action | Handler / caller | Evidence |
|---|---|---|---|
| Wet/hot fill, skipped aeration | `store_grain`, `manage_storage` action `aerate` | `storeGrain` (`tools/registry/storage.ts:1866`), `aerateStorage` (`:1226`) → `aerateGrainLot` (`engine/drying.ts:1712`) | source-verified |
| Wet-holding clock | harvest stamp + Night pass | `advanceWetHoldingClocks` (`engine/storage-logistics.ts:788`) called `engine/market-system.ts:415` | source-verified |
| Bin prep / bait | `manage_storage` actions `prep_bin`, `bait`, `bin_prep_status` | `prepBin` (`tools/registry/storage.ts:514`), `baitStoragePests` (`engine/storage-logistics.ts:510`) | source-verified |
| Wet/dry mixing | `store_grain` | `binMixingDecision` (`engine/storage-logistics.ts:1158`) gated `tools/registry/storage.ts:2094` | source-verified |
| Overfill | `store_grain`, `manage_storage` `move` | `storageCapacityAvailable` (`engine/storage-logistics.ts:754`), `moveStorageLot` (`tools/registry/storage.ts:1393`) | source-verified |
| Heating | Night pass | `siloHeatingRisk` (`engine/storage-logistics.ts:1018`), `siloHeatingLossBu` used `engine/market-system.ts:571` | source-verified |
| Pest contamination | Night spread + `manage_storage` `bait` | `advanceStoragePestsNight` (`engine/storage-logistics.ts:431`) called `engine/infrastructure-assets.ts:3288` | source-verified |
| Failed bin/silo | `inspect_infrastructure_asset`, `repair_infrastructure_asset` | `failedStorageSpoilageFactor` (`engine/infrastructure-assets.ts:1172`) used `engine/market-system.ts:527` | source-verified |
| Storm/flood | `protect_flood_assets`, events | `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:1233`), `protectAssetsFromFlood` (`:1569`) | source-verified |
| Dust explosion | Night tail | `applyStorageExplosion` (`engine/infrastructure-assets.ts:2177`) called `:3281` | source-verified |
| Combustion spread | Night tail | `applyStorageCombustionNight` (`engine/infrastructure-assets.ts:2793`) called `:3289` | source-verified |
| Drying | `manage_storage` `dry_batch`/`dry` | `dryBatch` (`tools/registry/storage.ts:793`) | source-verified |

No dryer machine id is invented; drying is the engine procedure. `enter_bin` is reachable (`tools/registry/storage.ts:1844`) but its dust gate is dead (Gate 7 finding F2).
