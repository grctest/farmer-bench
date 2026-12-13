# Stage 6 - Crop loss and quality

Question: does the surviving rootworm pressure reach persisted lot quality or harvested yield on corn/corn_early, and is it settled at every outlet?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Effective | daily rootworm quality enters the stand | `src/farmbench/engine/agronomy.ts:1663-1706`; `src/farmbench/engine/phenology.ts:701-736` | source-verified | pass |
| Effective | resistance and spray efficacy scale the reset | `agronomy.ts:1044-1061,1685,1702` | source-verified | pass |
| Settled | yield = potential x cumulativeQuality | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Settled | grade/value factors at harvest | `crop-completion-harvest.ts:1251-1263,1271-1286,1342-1360` | source-verified | pass |
| Settled | sale outlets consume lot value/grade | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` per `lat.md/enterprise-economics.md:41` | source-verified | pass |
| Honest | pest economics is not double-applied for insect + disease | `crop-completion-harvest.ts:1242-1250` | source-verified | **fail** - insect profile priced on disease pressure (WLD-CRW-M1) |

## Trace

Rootworm loss reaches the harvested lot through `cumulativeQuality` (one weighted quality category). The alert/advisory path is separate. At harvest, the persisted `settledPestProfileId` decides which profile prices the `pestValueFactor`. Because the pressure argument is always `diseasePressure`, an insect profile that won the in-season selection is priced on disease pressure whenever infection pressure is non-zero, and the disease loss was already applied by `diseaseSeverityYieldFactor` in the same settlement (`:1024-1028`). Conversely when `diseasePressure` is zero the rootworm profile contributes no harvest settlement at all - its whole effect is the season quality path. Both directions are source-verified.

## Verdict

Crop loss/quality: **partially functional**. Loss reaches the lot, but the harvest profile settlement is mis-attributed.
