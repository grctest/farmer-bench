# Stage 6 - Breeding and lifecycle timing

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `breed`; advanced reproduction; `manage_dairy` dry-off | source-verified | pass |
| Reachable | `BREEDING_WINDOWS.cow`: 450 days, 2.5 condition, 283 gestation | source-verified | pass |
| Executed | `advanceHerdGestation` live; `dairyDryOffDue(dayInMilk)` returns true at `DAIRY_DRY_OFF_LACTATION_DAY` | source-verified | pass |
| Effective | Wood lactation curve `woodLactationYieldLbPerDay`; 305-day lactation, 60-day dry period documented | source-verified (curve) / historical (periods) | partial |
| Observable | Calving due, lactation state in herd detail | source-verified | pass |
| Repeatable | Two dry-off authorities (245-day tool gate vs 305-day calibrated horizon) | prompt note / source shape | partial |

**Verdict.** Partial: DC-01 remains open - dry-off can be read from two different day numbers. Genetics merit and 2190-day lifespan are consumed by cohorts at source.
