# Findings and fixes - potato

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PT-01 | Low | Documented `pollination_dependent` identity absent from the row and bee authority. | Add the flag/effect if real, or correct the document. | Positive: one authority. Negative: a non-pollinated crop stays neutral. |
| PT-02 | Medium | The cure window is a static harvest grade input, not a temporal clock. | Persist `cureStartedDay` and advance storability per day in `advanceStoredCropQuality` using temperature/humidity. | Positive: a cool cured lot keeps US No.1. Negative: a warm uncured lot drops to sample. |
| PT-03 | Low | The 4-10 C / 90-95% RH storage band is not explicitly keyed in the generic stored-quality path. | Add a potato-specific holding profile. | Positive: warm cellar earns less. Negative: safe cellar unchanged. |
| PT-04 | Low | Planter machine scoping is not yet enforced (harvest scope is). | Extend `machineCapabilityVerdict` to planting. | Positive: a generic planter is refused. Negative: the scoped planter is accepted. |
| PT-05 | Low | No fixed-seed potato economics lane; the 550 cwt reference is a paper gross. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
`potatoBlightPressure`, `potatoCureOutcome` and stored-quality persistence reach
graded lots; the crop-scoped machines exist.
