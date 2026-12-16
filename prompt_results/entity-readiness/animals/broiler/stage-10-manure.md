# Stage 10 - Byproducts and manure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_manure` / `sell_bulk_lot` | source-verified | pass |
| Reachable | Manure domain or storage seam required | source-verified | pass |
| Executed | `calculateManureNutrients` converts mass to N/P/K; setback and winter gates run | source-verified | pass |
| Effective | Broiler 0.03 kg/head/day matches `SPECIES_LIFECYCLE_BASELINES.broiler.manureKgPerHeadPerDay` | source-verified | pass |
| Observable | `manureAlerts`; waste status | source-verified | pass |
| Settled | Mass conservation invariant within 1 kg | source-verified | pass |
| Repeatable | Fixed-seed persistence across a phase | not re-probed | unproven |

**Verdict.** Partial.
