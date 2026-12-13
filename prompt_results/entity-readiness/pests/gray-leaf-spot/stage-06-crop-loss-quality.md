# Stage 6 - Crop loss and quality

Question: does surviving gray leaf spot pressure reach persisted lot quality or harvested yield on corn/corn_early, and is the loss settled at every outlet?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Effective | daily disease term enters the stand | `src/farmbench/engine/agronomy.ts:1694-1701`; `src/farmbench/engine/phenology.ts:701-736` | source-verified | pass |
| Settled | harvest disease factor from persisted pressure | `src/farmbench/engine/crop-completion-harvest.ts:1004-1028` | source-verified | pass |
| Settled | yield = potential x cumulativeQuality | `crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Settled | grade/value factors at harvest | `crop-completion-harvest.ts:1024-1028,1251-1263` | source-verified | pass |
| Settled | outlets consume the lot | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` per `lat.md/enterprise-economics.md:41` | source-verified | pass |
| Accurate | profile matches the disease pressure | `crop-completion-harvest.ts:1013-1028` | source-verified | **fail** (WLD-GLS-M1) |

## Trace

Gray leaf spot loss is applied twice by design in different channels: the daily quality product (pest-quality category, sensitivity 0.15 for corn) and the harvest disease factor (`1 - pressure x maxYieldLoss`). The harvest branch reads the persisted infection pressure, so a wet season visibly lowers both bushels and the graded value. The defect is the profile used: a persisted insect id suppresses the disease profile and falls back to the 0.25 default max loss instead of 0.18.

## Verdict

Crop loss/quality: **partially functional**.
