# Stage 6 - Breeding and lifecycle timing

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `breed` via `manage_livestock`; advanced reproduction group | source-verified | pass |
| Reachable | `BREEDING_WINDOWS.ewe`: 240 days, condition 2.5, 147 gestation days | source-verified | pass |
| Executed | `advanceHerdGestation` live on Night; fractional litter accumulator | source-verified | pass |
| Effective | `gestationLossProbability` includes THI penalty; litter size 1.5 from the curve | source-verified | pass |
| Observable | Breeding status and calving/lambing due | source-verified | pass |
| Repeatable | Catalog and engine agree on 147 days (prompt note); gestation spans seasons | source-verified | pass |

**Verdict.** Partial: gestation value agrees; in-run lambing was not re-probed.
