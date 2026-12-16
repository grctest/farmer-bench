# Stage 4 - Weather and thermal conditions

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | thermal reads in the tick | source-verified | pass |
| Reachable | `weatherForStateRead` | source-verified | pass |
| Executed | `heatIntakeFactor`; fly strike season from `FLY_SEASON_MIN_TEMP_C` (27 C); shear relief via `shearReliefActive` | source-verified | pass |
| Effective | Strike risk 0.15 shorn vs 0.4 unshorn (documented); heat cuts intake | historical (rates) / source-verified (helpers) | partial |
| Observable | Heat window alert | source-verified | pass |
| Settled | Reaches health/wool quality | not re-probed | unproven |

**Verdict.** Partial.
