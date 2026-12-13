# Stage 4 - Live damage path

Question: does `wildlifeFieldFactor` apply capped vole damage that reaches persisted field yield?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | neutral without seam/stand | `src/farmbench/engine/wildlife.ts:506-514` | source-verified | pass |
| Executed | hidden pressure + control + cap | `wildlife.ts:517-531` | source-verified | pass |
| Effective | trailing pest-quality factor | `src/farmbench/engine/agronomy.ts:1693,994-1081` | source-verified | pass |
| Settled | daily product -> cumulativeQuality | `src/farmbench/engine/phenology.ts:740-778,943-976` | source-verified | pass |
| Settled | harvest yield from cumulativeQuality | `src/farmbench/engine/crop-completion-harvest.ts:445-449`; `src/farmbench/engine/yield.ts:28-33` | source-verified | pass |
| Observable | noisy readout only in observation | `src/farmbench/engine/observe-alerts.ts:3479-3516` | source-verified | pass |

## Trace

Vole damage is `pressure x 0.05 x remaining`, summed and capped at 0.18, then `1 - capped` multiplies the pest-quality category at the Night agronomy tick. `seasonQualityIndex` averages that category over the season and recombines it with the crop's sensitivity (alfalfa 0.15, corn 0.15, soybean 0.22), and the harvested yield is `yieldPotentialPerAcre x cumulativeQuality`. The loss is therefore persisted and settled, not just a note. Its size is bounded in stage 8.

## Verdict

Damage path: **fully functional** as plumbing; economically small.
