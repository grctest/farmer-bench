# 56-1 Orientation

Gate verdict: **Partially functional** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_field_status` (`*`) | `observabilityToolEntries` order 1.5 | paginated field rows | none | n/a | fields, soil, stands | soilClass, texture, compaction, stoneLoad, limeStatus, WFPS, trafficabilityReason, seedbed flags, emerged/replant flags | none | `src/farmbench/tools/registry/observability.ts:458` (`getFieldStatus`) | source-verified | Exposed/Observable pass for soil/history inputs to a human ranking; ranking tool itself consumes none of it (stage 2) |
| `get_soil_report` / `get_soil_status` (`*`) | `observeToolEntries` + alias entry `observability.ts:2186` | soil-test history read (alias forwards to `get_soil_report` entry) | none | n/a | soil tests, texture prior | lime/pH/test history | none | `src/farmbench/tools/registry/observe.ts:907` | source-verified | Pass |
| `get_variety_ranking` (`*`) | `observeToolEntries` order 70 | `rankVarieties(cropId, remainingGdd, frostRisk)` engine-only | none | n/a | static `VARIETIES` | ranking list only | none | `src/farmbench/tools/registry/observe.ts:1584` | source-verified | Partial: handler requires caller-supplied `remainingGdd`+`frostRisk` numbers (NaN → `VALIDATION_ERROR` via RangeError catch); no fieldId/market args read |
| `get_market_offers` (`*`) | observe entries | destination prices read | none | n/a | market state | offers separate from ranking | none | `src/farmbench/tools/registry/observe.ts` (observeToolEntries) | source-verified | Pass as a separate read; ranking never joins it |

Trace: all four are `*`-phase reads, reachable in every phase via `availableToolsForState`. No hidden state: soil inputs are published, but they terminate at the agent — `rankVarieties` signature is `(cropId, remainingSeasonGdd, frostRisk)` only (`engine/varieties.ts:198-210`).

Finding ref: VS-01 (stage 2).
