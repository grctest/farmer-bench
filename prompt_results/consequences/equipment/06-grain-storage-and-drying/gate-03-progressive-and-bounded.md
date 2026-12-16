# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | hold wet/hot grain; skip aeration; mix lots |
| Engine | `storage-logistics.ts#siloHeatingRisk`, `#SILO_HEATING_LOSS_RATE_PER_DAY` (0.002), `#binMixingSpoilageShare`, `#BIN_MOISTURE_SPREAD_LIMIT_PCT` (2), `#grainQualityDecayBu`; `drying.ts#mycotoxinRiskIndex`, `#heatDamageShare` (>60 C), `#wetBinSpoilageBu`, `#grainNightShrinkLoss`; `crop-quality.ts#advanceStoredCropQuality` (cumulative loss cap 0.95). |
| Integer settlement | bushels/cents integer; drying conserves dry matter `output = qty*(100-m)/(100-target)`. |
| Persistence | moisture/grade/wet hours/DON persist. |
| Observation | grade and heating alerts. |
| Recovery | dry/aerate/cool; isolation (CO_STORAGE_ISOLATION_COST_CENTS 500). |
| Buyer/disposal gate | sample grade at mycotoxin 50. |
| Ledger/NAV | fuel/fee once; write-down. |
| Exact source symbol | `drying.ts#mycotoxinRiskIndex`; `storage-logistics.ts#siloHeatingRisk` |
| Evidence class | source-verified |

**Verdict: PASS.** Every rate is bounded and clamped; no instant arbitrary reset.
