# Stage 3 - Economic threshold floor

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `economicThresholdForSpecies` | source-verified | pass |
| Reachable | via `pests.ts#economicThresholdPressure` | source-verified | pass |
| Executed | cost / (value x max loss x efficacy) | source-verified | pass |
| Effective | Treatment only when pressure >= threshold and net benefit > 0 | source-verified | pass |
| Observable | Threshold published with the decision | source-verified | pass |
| Settled | No silent purchase below threshold | source-verified (decision shape) | pass |

**Verdict.** Pass.
