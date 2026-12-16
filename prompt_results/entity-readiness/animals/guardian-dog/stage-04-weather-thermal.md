# Stage 4 - Weather and thermal: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads in the herd tick | source-verified | pass |
| Reachable | `weatherForStateRead` | source-verified | pass |
| Executed | Generic heat/cold bands apply to every species; `heatIntakeFactor` does not require a ration entry | source-verified | pass |
| Effective | Heat/cold changes reserves and health | source-verified (chain) / not re-probed | partial |
| Observable | Heat/cold alert | source-verified | pass |
| Settled | No separate posting | source-verified | pass |

**Verdict.** Partial.
