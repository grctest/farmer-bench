# Stage 4 - Weather and thermal: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads reach `advanceHerdForTick` | source-verified | pass |
| Reachable | `weatherForStateRead` is the single regime-aware resolver | source-verified | pass |
| Executed | `heatIntakeFactor` and `HEAT_DANGER_THI` (80) define the heat band; `thermalBandsForDay` sizes water | source-verified | pass |
| Effective | Heat cuts intake and raises mortality on the Night path; final carcass weight is affected through the same weight path used by grading (`meatChickenGrade` reads `avgWeightKg`) | source-verified (chain) / not re-probed (magnitude) | partial |
| Observable | Heat window alerts are in the observation alert tail; `poultryFlockObservation` covers photoperiod/molt | source-verified | pass |
| Settled | No separate posting; the effect is on weight/health | source-verified (shape) | partial |

**Verdict.** Partial: the heat chain is real at source; the numeric loss was not re-probed.
