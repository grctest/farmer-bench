# Stage 11 - Death, disposal and disease failure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | `SPECIES_LIFECYCLE_BASELINES.beef_feedlot.dailyMortalityRate = 0.0002` via `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) | source-verified |
| Death bookkeeping | death movements appended; head removed (`livestock-tick.ts`) | source-verified |
| Deadstock sale | `DEADSTOCK_NOT_SALEABLE` shared by livestock and animal-care outlets | source-verified |
| Invariants | `assertStateInvariants` -> livestock/manure modules | source-verified |
| Outlet bypass | sale gate runs before pickup/settlement; a withdrawn/diseased animal cannot be rerouted | source-verified |

## Findings

- FF-F06 (herd abstractions) is the only open note; no feedlot-specific corruption path was found.
