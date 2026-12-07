# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | `SPECIES_LIFECYCLE_BASELINES.swine_finish.dailyMortalityRate = 0.0003` via `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) | source-verified |
| Death bookkeeping | death movements appended; head removed (`livestock-tick.ts`) | source-verified |
| Deadstock sale | `DEADSTOCK_NOT_SALEABLE` shared by livestock and animal-care outlets | source-verified |
| Disease failure | ASF/PRRS standstill persists on `herd.disease` and blocks sale until it expires | source-verified |
| Invariants | `assertStateInvariants` -> livestock/manure modules | source-verified |

## Findings

- SW-F02 (age clock) also applies.
- Disposal as a distinct work path (rendering/burial/composting) was not traced in this session; the carcass/mortality record and deadstock rejection are verified.
