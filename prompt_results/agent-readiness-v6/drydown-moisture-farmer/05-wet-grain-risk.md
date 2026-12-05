# Stage 5 — Wet-grain risk

**Gate verdict: functional in source.** Wet-holding clocks, the mycotoxin index, silo-heating risk, bin preparation/mixing, one-time Night shrink, heating loss and the co-storage stamp all have live Night callers in `createMarketSystem`.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Wet-holding clock | `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:788`) called every phase in `createMarketSystem` (`market-system.ts:407`); `WET_HOLDING_LIMIT` notices (`:411-425`) | source-verified |
| Harvest stamp | `wetHoldingClockAtHarvest`/`withWetHoldingClockAtHarvest` (`drying.ts:1265,1301`); `store_grain` stamps a clock when the lot is above the catalog safe maximum (`storage.ts:2049-2101`) | source-verified |
| Mycotoxin index | `mycotoxinRiskIndex` (`drying.ts:918`) with `MYCOTOXIN_RISK_COEFFICIENT = 0.02` (`:854`) and `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (`:856`); catalog profile coefficient (`:890-910`) | source-verified |
| Silo heating | `siloHeatingRisk` (`storage-logistics.ts:1004`) evaluated Night with a provisional 25 °C warm-grain assumption (`market-system.ts:450,542-550`); realised loss `SILO_HEATING_LOSS_RATE_PER_DAY` (`:563-588`) | source-verified |
| Bin prep | `BIN_PREP_MULTIPLIER_PREPPED = 0.6`, `BAITED = 0.45`, `UNPREPPED = 1.0` (`storage-logistics.ts:335-339`); `prepBin` (`storage.ts:513`) and `binPrepSpoilageMultiplier` in Night shrink (`market-system.ts:510-520`) | source-verified |
| Bin mixing | `binMixingDecision` (`storage-logistics.ts:1144`) refuses wet-into-dry storage with `BIN_MOISTURE_SPREAD` (`storage.ts:2031-2048`); Night mixing share through `binMixingSpoilageShare`/`binMixingSpoilageLoss` (`drying.ts:310-380`) | source-verified |
| One-time shrink | A single Night map computes one `grainNightShrinkLoss` per lot and posts `storage`/`heating` losses once through `postMarketRealizedLoss` (`market-system.ts:487-635`); `hasCombineLossApplied` is the analogous single-writer stamp for combine loss (documented in `lat.md/crop-operations.md#Harvest losses and field history`) | source-verified |
| Staged vs stored | `stagedOutdoor` open-air path vs wet-bin vs prepped/unprepped bin branch inside `grainNightShrinkLossBase` (`drying.ts:310-380`) | source-verified |
| Co-storage stamp | `applyCoStoredRiskIndexesNight` (`drying.ts:1192`) called Night (`market-system.ts:621`); `coStoredMycotoxinRisk` (`drying.ts:1127`); `transferGrainLot` clears stale stamps (`storage-logistics.ts:898`) | source-verified |
| Pests | `storagePestNightGrowth` (`storage-logistics.ts:406`), `advanceStoragePestsNight` (`:431`), `storagePestBuyerGate` (`:606`) used by haul (`crop-haul.ts:529`) | source-verified |
| Observation | `get_storage_status` (`observability.ts:226`) exposes index, heating, next-day spoilage and status; `SILO_HEATING` notice names `manage_storage` (`market-system.ts:578-587`) | source-verified |
| Ledger/NAV | Shrink posts balanced `storage`/`inventory` and `heating`/`inventory` entries (`market-system.ts:622-635`) | source-verified |
| Gate verdict | Functional in source | source-verified |

## Notes

- A dried lot clears its wet clock through `clearWetClockIfDry` (`drying.ts:119`) only when it reaches the catalog safe maximum, so a partially dried lot keeps paying wet-bin risk until it is actually safe.
- The Night pass skips root weight lots (`market-system.ts:497-499`) because `advanceStoredCropQuality` is the single root-decay writer; grain and oilseed keep the canonical path.
