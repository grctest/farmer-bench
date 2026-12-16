# Stage 6 - Breeding and lifecycle timing

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `breed` via `manage_livestock`; advanced reproduction | source-verified | pass |
| Reachable | `BREEDING_WINDOWS.doe`: 240 days, 2.5 condition, 150 gestation days (table value) | source-verified | pass |
| Executed | `advanceHerdGestation` is the live authority; `advanceReproductionNight` handles timed AI | source-verified | pass |
| Effective | `gestationLossProbability` with THI penalty; sow litter accumulates fractionally | source-verified | pass |
| Observable | Breeding status / farrowing due | source-verified | pass |
| Repeatable | Catalog and engine agree on 114-day gestation (prompt note); `BREEDING_WINDOWS` entry reads 150 for `doe` while `sow` is the swine id | source-verified drift to flag | partial |

**Verdict.** Partial: the 115-vs-114 premise is historical, but the `doe` vs `sow` window key is a naming drift worth a Low finding.
