# Stage 4 - Weather and thermal conditions

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads in `advanceHerdForTick` | source-verified | pass |
| Reachable | `weatherForStateRead` | source-verified | pass |
| Executed | `heatIntakeFactor`; THI danger band 80 | source-verified | pass |
| Effective | Heat suppresses intake and gain | source-verified (chain) / not re-probed (magnitude) | partial |
| Observable | Heat window alert | source-verified | pass |
| Settled | Reaches final weight through the same weight path grading reads | source-verified (chain) | partial |

**Verdict.** Partial.
