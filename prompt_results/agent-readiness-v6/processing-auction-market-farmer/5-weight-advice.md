# 73 Stage 5 — Weight advice

Verdict: **Partially functional** (source-verified, advisory only). It cannot invent a price or bypass a gate, but one advice value is unreachable and invalid weights are silently classed (PA-07).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `manage_markets action=weight {species, weightKg}` | `market-rhythm.ts:20-103` order 114, `M/A/E` | weight branch `63-96` | none | `advanceMarketRhythmNight` (`engine/market-rhythm.ts:83-134`, caller `finance-system.ts:201`) moves crop/livestock report prices, not advice | none | result `{cls,advice,targetKg,requestedSpecies?}` | none | `engine/market-rhythm.ts#weightClassAdvice:155-167` | Advisory; PA-07 |
| `qualityAdjustedPriceCents` (downstream pricing, not advice) | engine | `market-sale-paths.ts:320` | none (pure) | n/a | grade-adjusted quote | n/a | feeds spot/contract settlement | `engine/market-sale-paths.ts:320,484` | Source-verified live caller |

Trace: species aliases cattle←`cattle|feedlot|beef_cow_calf|dairy_cow`, hog←`hog|swine|pig`; others `VALIDATION_ERROR` (`market-rhythm.ts:65-82`). Thresholds cattle 450/620/800 kg, hog 90/120/145 kg (`market-rhythm.ts:35-38`). `weightKg` is `numberArg(...,0)` with no finite/positive validation (`83`), so missing/negative/0 weight returns `light/wait`. The type admits `advice:'finish'` (`42-45`) but the function only ever returns `wait` (light) or `sell` (target/heavy) (`160-166`) — `finish` is dead. No sale tool reads this advice, so it can neither set price nor clear `IMMATURE_BATCH`/weight acceptance; a real timing decision must come from `get_herd_status.avgWeightKg` + processor weight bounds (`livestock-processing.ts:249-277`).
