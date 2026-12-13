# Stage 6 - Crop loss and quality

Question: does surviving aphid pressure reach persisted lot quality or harvested yield on soybean, and is the loss settled at every outlet?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Effective | daily aphid quality enters the stand | `src/farmbench/engine/agronomy.ts:1663-1706`; `src/farmbench/engine/phenology.ts:701-736` | source-verified | pass |
| Effective | spray/resistance scale the reset | `agronomy.ts:1044-1061,1685,1702` | source-verified | pass |
| Settled | yield = potential x cumulativeQuality | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Settled | value/grade factors at harvest | `crop-completion-harvest.ts:1251-1286` | source-verified | pass |
| Settled | outlets consume the lot | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` per `lat.md/enterprise-economics.md:41` | source-verified | pass |
| Honest | no cross-guild double pricing | `crop-completion-harvest.ts:1242-1250` | source-verified | **fail** (WLD-SBA-M1) |

## Trace

Aphid loss reaches the lot through the weighted pest-quality category of `cumulativeQuality`. At harvest, the persisted profile id picks the profile but the pressure is always `diseasePressure`, so an aphid profile can be priced on soybean white-mould infection pressure and the disease is priced twice, or the aphid settles nothing when infection pressure is zero.

## Verdict

Crop loss/quality: **partially functional**.
