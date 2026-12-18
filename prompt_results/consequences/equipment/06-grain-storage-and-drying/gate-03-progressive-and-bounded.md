# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Hold wet/hot grain (do nothing), skip aeration, mix lots, overfill, let inspection lapse, enter a dusty bin. |
| Registration/availability predicate | n/a (Night-driven); all inputs are state-derived. |
| Handler | `market-system.ts#createMarketSystem` storage pass; `infrastructure-assets.ts#advanceInfrastructureNight`/`applyStorageNightTail`. |
| Engine mutation | `storage-logistics.ts#advanceWetHoldingClocks` (+6/6/4/8 h per phase = 24 h/day); `#grainQualityDecayBu` `q*(1-(1-rate)^days)*prep`; `#siloHeatingRisk` (>20% moisture, >20 C, >24 h; oilseed 15/15/12) and `#siloHeatingLossBu` at `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002`; `#binMixingSpoilageShare` `min(0.25,(spread-2)*0.04)`; `storage.ts`/`drying.ts#wetBinSpoilageBu` `q*(1-(1-0.001)^hours)*prep`; `#mycotoxinRiskIndex` capped 0..100; `#storageDustLoadPct` capped 0..100; explosion condition loss capped 25 pts and lot share capped 0.1; pest population capped 100; `crop-quality.ts#advanceStoredCropQuality` loss share capped 0.95. |
| Scheduler/Night caller | Night, every day; wet clock also every phase. |
| Persisted state | Wet hours, moisture, quantity, grade, storage loss share, structure condition/pest population, failed flags. |
| Observation/alert | `WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_HEATING_CONTAGION`, `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION`, `STORAGE_PEST_SPREAD`, `INFRASTRUCTURE_*`. |
| Recovery action | Dry, aerate, cool, transfer, bait, repair. |
| Buyer/disposal gate | Persisted grade/moisture. |
| Ledger/NAV settlement | Night `storage`/`heating` loss postings; explosion 25,000c liability; bait/prep/repair debits. |
| Exact source symbol | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss`; `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Evidence class | source-verified |

**Verdict: PASS.** Every rate is a bounded exponential decay or an explicit clamp; losses round to integer bushels/cents at settlement; nothing resets instantly (drying is the only reset and it costs fuel/fee and posts shrink).
