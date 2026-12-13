# Stage 6 - Crop loss and quality

Question: does surviving white mould pressure reach persisted lot quality or harvested yield on soybean, and is the loss settled at every outlet?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Effective | daily disease term enters the stand | `src/farmbench/engine/agronomy.ts:1694-1701`; `src/farmbench/engine/phenology.ts:701-736` | source-verified | pass |
| Settled | harvest disease factor from persisted pressure | `src/farmbench/engine/crop-completion-harvest.ts:1004-1028` | source-verified | **partial** - only when last-value > 0 |
| Settled | yield = potential x cumulativeQuality | `crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Settled | value/grade factors at harvest | `crop-completion-harvest.ts:1024-1028,1251-1286` | source-verified | pass |
| Settled | outlets consume the lot | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` per `lat.md/enterprise-economics.md:41` | source-verified | pass |
| Accurate | correct profile for the disease pressure | `crop-completion-harvest.ts:1013-1028` | source-verified | **partial** (WLD-WM-M3) |

## Trace

Season loss reaches the lot through the weighted pest-quality category (soybean sensitivity 0.22). Harvest adds `diseaseSeverityYieldFactor(diseasePressure, profile?.maxYieldLossPct)` when the soybean branch sees `stand.infectionPressure > 0`. Because the stand's infection pressure is last-value and becomes 0 at mature stage, a harvest after maturity books no disease factor even in a heavily infected season; the season quality loss remains. When a non-disease persisted profile wins the id lookup, the default 0.25 max loss replaces white mould's 0.22.

## Verdict

Crop loss/quality: **partially functional**.
