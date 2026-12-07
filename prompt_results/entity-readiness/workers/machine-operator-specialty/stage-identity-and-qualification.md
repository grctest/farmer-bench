# Stages 1 and 3 — Identity/reachability; skill, qualification and training

## Verdict
- Stage 1: **Fully functional** at the source level.
- Stage 3: **Fully functional** at the source level.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `manage_workforce` | `setWorkerSpecialty` | workforce | `upsertWorkerSeam({specialty})` | qualification reads it | `workerSeams[].specialty` | `SKILL_TOO_LOW` | none | `workforce.ts:944` | source-verified |
| 1 | catalog | `WORKER_SPECIALTIES.machine_operator = {label:'Field and harvest machinery', minSkill:0.6}` | — | — | — | static | provider-visible | — | `workforce.ts:32` | source-verified |
| 3 | work binding | `SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport_machine, roll, mulch, stone_pick, bale_straw, mow_forage, rake_forage, bale_forage, irrigate_run, construct to `machine_operator` | `operatorQualifiedForOperation` | binds/rejects | per tick | operator binding | generic | none | `scheduler/index.ts:241` | source-verified |
| 3 | qualification | specialty + `WORKER_SPECIALTIES[requiredSpecialty].minSkill` | `operatorQualifiedForOperation` | rejects | per tick | worker state | generic | none | `scheduler/index.ts:278,353` | source-verified |
| 3 | no false cert gate | spray cert branch only when `operation === 'spray'` | `operatorQualifiedForOperation` | no cert required for machine ops | — | — | — | — | `scheduler/index.ts:370` | source-verified |

## Trace
`machine_operator` is a distinct specialty with 0.6 floor (`workforce.ts:32`). Every field/harvest
operation named in the prompt is mapped to it in `SPECIALTY_FOR_OPERATION`
(`scheduler/index.ts:241-262`). Qualification re-checks specialty, the 0.6 minSkill, availability,
the daily shift cap and (for mapped operations) spend authority; spray certifications are only
required for `spray`, so no false certification gate is imposed on machine work
(`scheduler/index.ts:278-392`).
