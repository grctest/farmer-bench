# Stage 4 - Weather and thermal conditions

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads in `advanceHerdForTick` | source-verified | pass |
| Reachable | `weatherForStateRead` single resolver | source-verified | pass |
| Executed | `heatIntakeFactor` and THI bands; `livestock-breeding.ts#thiConceptionPenalty` is exported and used inside `gestationLossProbability`, bounded at 0.15 | source-verified | pass |
| Effective | Heat cuts intake and conception, raises early loss | source-verified (chain) / not re-probed (magnitude) | partial |
| Observable | Heat window in alerts; `COLD_DANGER_WINDCHILL_C` (-12 C) warning | source-verified | pass |
| Settled | Effect is on production/condition, no separate posting | source-verified (shape) | partial |

**Verdict.** Partial. C-F1 (no THI/conception authority) is resolved at source.
