# Stage 5 - Health and biosecurity

**Status: Partially functional (source-verified).** Treatment, withdrawal, disease progression, welfare and death all remove or reduce the dog's protective contribution on the next tick, and no caller can declare a dog healthy. There is no reproduction state to create. Reportable diseases are the generic herd path, not a dog-specific one.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Treatment + withdrawal recorded | `manage_livestock action:treat` | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; `livestock-cohorts.ts#saleGateForHerd` | `treatments[]`, per-animal stamps | withdrawal alert | sale refusal | source-verified |
| Sick dog stops protecting | predation | `species-husbandry.ts#guardianWalkReduction` health factor `((health - 40)/30)`, zero below 40; `predation.ts#assignGuardian` refuses `GUARDIAN_UNHEALTHY` under 70 | `healthPct` | status | deterrence 0 | source-verified |
| Dead dog stops protecting | predation/mortality | `withoutGuardianWalkStamp` on death; headFactor 0 | head, predation stamp | notices | deterrence 0 | source-verified |
| No caller can declare healthy | tool boundary | health is engine state; no tool arg sets `healthPct` directly (treat only records courses and clears conditions through precision checks) | n/a | n/a | n/a | source-verified |
| Vaccination persists | `manage_livestock action:vaccinate` | `livestock-disease.ts#vaccinateHerd` (bounded records) | `vaccinations` | status | coverage | source-verified |
| No breeding state can be created | `breed`, sync, embryo | `breedingSpeciesForHerd('guardian_dog') = null` -> `VALIDATION_ERROR`; `advanced-reproduction.ts#breedable` -> `WRONG_SPECIES`; `transferEmbryo` same | none | rejection | none | source-verified |

## Trace

Health is ordinary herd state. The guardian-specific consequence is that `guardianWalkReduction` multiplies walk freshness by head and health factors, and `assignGuardian` refuses a dog below 70 health or with a stale walk. A treatment course adds a withdrawal record that the generic sale gate reads. There is no dog reproduction path: every breeding entry rejects the species before state is written.

## Findings

No new live-path finding in this stage beyond GD-05 (the `workingAnimal` flag is unread) in stage 1.
