# Stage 1 - Identity, service ID and discovery

Verdict: **Functional.** The paid source carries the published terms and the free alternatives are distinct entries.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Paid row: 0.82 accuracy, 0.01 bias, 2,000c, 0-day lag, 0 owner-hours | `info-network.ts#PUBLISHED_ADVICE_SOURCES:126-134` | source-verified |
| No seller conflict | `sellsRecommendation: false` (`:133`) | source-verified |
| Free extension bulletin: 0.78 | `:66-74` | source-verified |
| Free neighbour coffee: 0.55 | `:54-64` | source-verified |
| One advice tool | `registry/info-advice.ts:238` (`get_advice`) | source-verified |
| Sources are separate ids, no alias collapse | distinct entries in the table; `adviceSource` by id | source-verified |
| Weather topics admitted | `isWeatherAdviceTopic`; tool description lists weather/heat/cold/storm/frost | source-verified |
| Free alternatives stay reachable without a subscription | no gating of other sources by subscription (`advisedVisitCostCents` only zeroes covered ones) | source-verified |

## Trace

`TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `get_advice` -> `adviceSource('paid_weather_service')` -> source row.

## Notes

- The paid source is only marginally more accurate than the free extension bulletin (0.82 vs 0.78).
