# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | `SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.dailyMortalityRate = 0.0001` via `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) | source-verified |
| Lifespan | growth curve `lifespanDays: 2920` | source-verified |
| Death bookkeeping | death movements appended in `livestock-tick.ts`; head removed | source-verified |
| Deadstock sale | `DEADSTOCK_NOT_SALEABLE` shared by livestock and animal-care outlets | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` -> livestock/manure modules | source-verified |
| Calf loss | dystocia `calfLost` removes the newborn and records a death movement | source-verified |

## Findings

- BC-F01/BC-F03 (age clock) also affect whether a dead/aged cow is correctly classified.
- No beef-specific invariant was found that would catch a calved dam older than the herd clock; this is the invariant side of BC-F01.
