# Stage 8 - Harvest execution and product grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `harvest_fish_pond` | source-verified | pass |
| Reachable | `createFishHarvestWorkOrder` binds qualified resources | source-verified | pass |
| Executed | `harvestFishPond` mints integer `fish` inventory with persisted grade | source-verified | pass |
| Effective | `fishGrade(healthPct)`: A >= 85, B >= 70, else C; multipliers `FISH_GRADE_MULTIPLIERS` 1.1/1.0/0.85 | source-verified | pass |
| Observable | Grade carried on the lot | source-verified | pass |
| Settled | Health is persisted pond truth, not a caller label | source-verified | pass |

**Verdict.** Partial: grade computation is a pass at source; a rejected work order rollback was not re-probed.
