# Stage 5 - Health and biosecurity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Treatment | `src/farmbench/engine/livestock-health.ts#recordTreatment`; withdrawal tracked | source-verified |
| Working-capacity health gate | `guardianHerdReduction`/`assignGuardian` require health >= `GUARDIAN_MIN_HEALTH_PCT` (40) and head > 0 (`src/farmbench/engine/predation.ts`) | source-verified |
| No caller bypass | assignment validates the dog's persisted species/head/health; a dead dog is rejected without mutation | source-verified |
| Reproduction absent | no breeding window or reproduction curve for the dog; the breeding gate keys on species names that exclude it | source-verified |

## Findings

None new. A sick dog stops contributing protection because `guardianWalkReduction` returns 0 below the health floor.
