# Stage 2 — Gain math

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | n/a | Night tick settlement, not a tool |
| Reachable | Pass | Requires a catalog feed ratio and consumed feed (`livestock-tick.ts:495`) (source-verified) |
| Executed | Pass | `cohortGrowthPotentialKg`/`dailyGainCeilingKg` bound live tick gain (`livestock-tick.ts:501-506`) (source-verified) |
| Effective | Pass | `gainKg = min(feedGainKg, cohortGrowthPotentialKg) * discipline.gainMultiplier`; `avgWeightKg` grows from it (source-verified) |
| Observable/recoverable | Pass | `growth_curve` action and status read the curve (source-verified) |
| Settled/durable | Pass | Weight persists on the herd and drives sale pricing (source-verified) |
| Repeatable/economical | Pass | Two batches gain independently under the same tick path (source-verified) |

## Trace

`dailyGainCeilingKg` (`livestock-growth.ts:180`) uses the feedlot curve (`peakDailyGainKg: 1.5`, `marketWeightKg: 650`) and an age-share factor, returning `min(peak*ageFactor, remaining)`. `feedConversionAtWeight` (`:194`) scales the catalog FCR 6 by `0.8 + share*0.4`. `feedConversionGainKg` in `livestock-tick.ts:499` converts consumed feed to gain, and `:501-506` caps it by the liveweight ceiling and multiplies by `discipline.gainMultiplier`. A poor ration lowers `gainMultiplier` at `livestock-husbandry.ts:302`, so sale weight falls rather than only a notice being emitted. No runtime probe was run.
