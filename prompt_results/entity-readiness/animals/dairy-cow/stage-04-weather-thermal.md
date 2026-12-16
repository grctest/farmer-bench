# Stage 4 - Weather and thermal: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads in `advanceHerdForTick`/`advanceHerdDetail` | source-verified | pass |
| Reachable | `weatherForStateRead` | source-verified | pass |
| Executed | `heatIntakeFactor`; THI band 80; cold windchill -12 C warning | source-verified | pass |
| Effective | Heat cuts intake and milk yield | source-verified (chain) / not re-probed (magnitude) | partial |
| Observable | Heat/cold alert with next tool | source-verified | pass |
| Settled | Milk output reflects intake through the detail tick | source-verified (chain) | partial |

**Verdict.** Partial.
