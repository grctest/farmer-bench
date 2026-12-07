# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | `SPECIES_LIFECYCLE_BASELINES.sheep.dailyMortalityRate = 0.0002` via `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) | source-verified |
| Copper deaths | `assessCopperPoisoning.deathsHead` applied once through the minerals handler (`livestock-nutrition.ts`) | source-verified |
| Flystrike mortality | `flyMortality: 0.001` for sheep (`livestock-husbandry.ts`) | source-verified |
| Death bookkeeping | death movements appended; head removed | source-verified |
| Deadstock sale | `DEADSTOCK_NOT_SALEABLE` shared by outlets | source-verified |
| Invariants | `assertStateInvariants` -> livestock/manure modules | source-verified |

## Findings

- SH-F02 (herd abstractions) applies: one herd clock and head count mix ewes and lambs; no sheep-specific invariant was found.
- Copper consequences are applied by one assessment result, which is the structure that prevents double-posting.
