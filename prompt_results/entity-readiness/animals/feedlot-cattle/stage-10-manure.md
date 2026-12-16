# Stage 10 - Byproducts and manure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_manure`; manure storage tools | source-verified | pass |
| Reachable | Manure domain or storage seam | source-verified | pass |
| Executed | `calculateManureNutrients`; setback/winter gates | source-verified | pass |
| Effective | 20 kg/head/day matches `SPECIES_LIFECYCLE_BASELINES.beef_feedlot`; CFO thresholds read AU | source-verified | pass |
| Observable | `manureAlerts`; MMP status | source-verified | pass |
| Settled | Mass conservation invariant | source-verified | pass |

**Verdict.** Partial: facility choice feeds the MMP/AU authority at source; a fixed-seed persistence check was not run.
