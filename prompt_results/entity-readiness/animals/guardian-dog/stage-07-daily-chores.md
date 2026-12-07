# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Walk chore | `SPECIES_CHORES.walk_guardian_dogs` (7-day interval, 800c cost, +1 health) | source-verified |
| Chore state consumed | `guardianWalkReduction` reads the persisted `guardianWalkYearIndex/Day` stamp with a freshness decay (`GUARDIAN_WALK_FRESH_DAYS`) | source-verified |
| Yard chores | `repair_yard` (30 d, 12,000c), `water_yard` (1 d, 400c) | source-verified |
| Wage once | chores charge the published cost on the call and stamp the interval | source-verified |

## Findings

None new. An unwalked dog's protective share decays to zero, so the chore is consequential, and a blocked chore leaves the old stamp rather than paying twice.
