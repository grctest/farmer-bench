# Stage 4 - Weather and thermal conditions

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads in the tick | source-verified | pass |
| Reachable | `weatherForStateRead` | source-verified | pass |
| Executed | `heatIntakeFactor`; THI band 80 | source-verified | pass |
| Effective | Heat cuts intake, flows to gain and welfare | source-verified (chain) / not re-probed (magnitude) | partial |
| Observable | Heat window alert | source-verified | pass |
| Settled | No separate posting | source-verified (shape) | partial |

**Verdict.** Partial: whether a ventilation intervention changes persisted thermal state on the next tick is not proven.
