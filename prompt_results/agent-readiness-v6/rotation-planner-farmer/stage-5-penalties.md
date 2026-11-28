# Stage 5: penalties

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Tight-rotation pathogen/weed factors price quality | agronomy daily pass | `refinedRotationQualityFactor`, pressure helpers live | quality factor applied daily | n/a | stand quality | n/a | graded lot value | crop-quality.ts | source-verified |
| Root-crop interval and continuous-corn factors exist | read/engine helpers | `rotationAcceptance`, `continuousCornFactorForHistory` live | advisory / conditional | n/a | n/a | reasons | n/a | field-history.ts, yield.ts | source-verified |
| Harvest drops the continuous-corn ceiling | harvest completion | `harvestedYield` called with 3 args | ceiling not applied | scheduler completion | lot yield | n/a | unadjusted lot value | crop-completion.ts:1662 | source-verified |
| Zone path applies penalty exactly once | `realism_v1` zones | `zonedRotationPenaltyFactor` live | single quality factor | n/a | zone quality | n/a | graded lot | agronomy.ts:1525 | source-verified |

## Complete source trace

Pathogen and weed pressure feed `refinedRotationQualityFactor` into daily quality; zone penalties reach quality once through `zonedRotationPenaltyFactor` (R-05 now live for the main zone helpers). The separate continuous-corn harvest ceiling is implemented in `harvestedYield` as an optional fourth argument but is not passed by the live harvest completion path (R-02), so a fourth consecutive corn harvest does not pay the documented ceiling. Field and zone paths otherwise agree on the quality penalty.

## Stage findings

- R-02: continuous-corn ceiling dropped at harvest.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
