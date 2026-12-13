# Stage 4 - Live damage path

Question: does `wildlifeFieldFactor` apply capped rabbit damage that reaches persisted field yield?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | neutral without seam/stand | `src/farmbench/engine/wildlife.ts:506-514` | source-verified | pass |
| Executed | hidden pressure + control + cap | `wildlife.ts:517-531` | source-verified | pass |
| Effective | trailing pest-quality factor | `src/farmbench/engine/agronomy.ts:1693,994-1081` | source-verified | pass |
| Settled | daily product -> cumulativeQuality | `src/farmbench/engine/phenology.ts:740-778,943-976` | source-verified | pass |
| Settled | harvest yield from cumulativeQuality | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Observable | noisy readout only | `src/farmbench/engine/observe-alerts.ts:3479-3516` | source-verified | pass |

## Trace

Rabbit damage is `pressure x 0.035 x remaining`, summed and capped at 0.18, then `1 - capped` multiplies the pest-quality category. `seasonQualityIndex` averages it and applies the crop sensitivity (alfalfa 0.15, soybean 0.22, wheat 0.21); harvest yield is `yieldPotentialPerAcre x cumulativeQuality`. Only the 0-90 window contributes, so the effective exposure is shorter than the seasonal band suggests. Size is bounded in stage 8.

## Verdict

Damage path: **fully functional** as plumbing; economically small.
