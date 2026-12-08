# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed; unchanged - SW-F02 remains).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | `SPECIES_LIFECYCLE_BASELINES.swine_finish.dailyMortalityRate = 0.0003` via `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) | source-verified |
| Death bookkeeping | death movements appended; head removed (`livestock-tick.ts`) | source-verified |
| Deadstock sale | `DEADSTOCK_NOT_SALEABLE` shared by livestock and animal-care outlets | source-verified |
| Disease failure | ASF/PRRS standstill persists on `herd.disease` and blocks sale until it expires | source-verified |
| Invariants | `assertStateInvariants` -> livestock/manure modules | source-verified |

## Findings

- SW-F02 (age clock) also applies - including the 240-day post-farrowing rebreeding block it causes.
- Disposal as a distinct work path (rendering/burial/composting) IS present: `animal_care` task `dispose` (`src/farmbench/tools/registry/animal-care.ts:683-711`, `:1710`), recorded by the mortality path (`registry-livestock.ts:2958`), with nightly compounding for undisposed dead stock (`src/farmbench/engine/livestock-husbandry.ts:1524-1638`). [Enhancement pass: SW-F06 invalidated - the earlier "not traced" statement is resolved.]
