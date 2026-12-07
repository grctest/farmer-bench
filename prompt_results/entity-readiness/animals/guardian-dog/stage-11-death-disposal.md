# Stage 11 - Death, disposal and disease failure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mortality | `dailyMortalityRate: 0.0002` (calibrated baseline) via `settleMortality` | source-verified |
| Protection drops | `guardianWalkReduction` returns 0 at head 0 or health below the floor; `guardianHerdReduction` recomputes from live dogs each Night | source-verified |
| Dead dog cannot be assigned | `assignGuardian` rejects head <= 0 / low health without mutation (`src/farmbench/engine/predation.ts`) | source-verified |
| Deadstock | `DEADSTOCK_NOT_SALEABLE` shared by livestock and animal-care outlets | source-verified |
| Invariants | `assertStateInvariants` -> livestock/manure modules | source-verified |

## Findings

None new. A dead dog immediately weakens the protected herd's risk product on the next recomputation.
