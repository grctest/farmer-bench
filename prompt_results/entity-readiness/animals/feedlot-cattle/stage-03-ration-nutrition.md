# Stage 3 - Ration and nutrition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water | source-verified | pass |
| Reachable | `SPECIES_RATIONS.feedlot` requires cattle-grain + hay, silage substitute | source-verified | pass |
| Executed | `evaluateRation` completeness scoring | source-verified | pass |
| Effective | `herdSufficiency` and `penConditionGainFactor` scale gain; grass-only grade cap is `livestock-processing.ts#beefCarcassGrade` | source-verified | pass |
| Observable | Incomplete-ration notice | source-verified | pass |
| Settled | Feed reserve 30c/kg | source-verified | pass |

**Verdict.** Partial: grain+hay, silage substitute and grass-only grade cap are live; realized gain deltas were not re-probed.
