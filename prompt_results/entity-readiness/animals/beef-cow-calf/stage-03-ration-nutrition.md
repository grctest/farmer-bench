# Stage 3 - Ration and nutrition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water | source-verified | pass |
| Reachable | `SPECIES_RATIONS.beef_cow_calf` requires hay + mineral-mix; substitutes silage, cattle-grain | source-verified | pass |
| Executed | `evaluateRation` scores completeness against the table | source-verified | pass |
| Effective | `herdSufficiency` combines feed/water before `updateLivestock` scales output; `conditionDrift` moves condition | source-verified | pass |
| Observable | `reserveQualityReport` warns on under-one-day cover | source-verified | pass |
| Settled | Feed reserve at 30c/kg | source-verified | pass |

**Verdict.** Partial: ration logic is live; the thin-cow-fails-breeding gate was verified only through `BREEDING_WINDOWS` condition 2.5, not re-probed end to end.
