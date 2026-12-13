# Stage 2 - Prevention

Goal: vaccination, health programmes, predation/hygiene controls and their real effect on disease risk.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler | Engine effect | Class |
|---|---|---|---|---|
| Vaccinate a herd | `husbandry_task task=vaccinate` | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`husbandry_task`, order 90) invoke at `animal-care.ts:352-852` | `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (`:361-389`) writes a one-year record, min 30-day interval (`VACCINATION_MIN_INTERVAL_DAYS`, `:79`), keeps the last five records | source-verified |
| Cold chain is real | same | `animal-care.ts:600-628` draws `uniform(seed,'livestock',day,'vaccine:<herd>:<year>',0)` against `vaccineEfficacy(state)` | a failed roll pays the task cost but writes no vaccination; result reports `vaccineEfficacy` and `vaccineEffective` | source-verified |
| Coverage feeds risk | Night disease roll | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`:277-295`) calls `vaccinationCoverageFor` (`:97-123`), 0.25 coverage per effective dose, capped at 1 | `annualRisk` multiplied by `(1 - vaccinationCoverage)` | source-verified |
| Preventive programme | `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` orders 94.1-94.3 | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, `#runHealthDiagnostic` (`:210`), `#healthProgrammeCoverage`; programme coverage enters `advanceHerdDisease` through `programmeCoveragePct` fallback (`livestock-disease.ts:283-285`) | source-verified |
| Programme vaccination | `run_herd_diagnostic kind=vaccinate` | `herd-health-programme.ts:316-356` | same cold-chain roll then `vaccinateHerd(..., efficacy)`; skill floor and `vet_assistant` certification gate (`:235-241`) | source-verified |
| Paid task is not immunity | all vaccinate paths | above | immunity exists only as a vaccination record; a failed cold-chain roll or a >365-day-old record contributes zero coverage | source-verified |
| Predation controls | `manage_predation action=register/install/hygiene/dispose/assign_guardian/status/risk` | `src/farmbench/tools/registry/predation.ts#predationToolEntries` order 95.4 | `src/farmbench/engine/predation.ts#installPredatorControl` (`:703`), `#checkBarnHygiene` (`:789`), `#chooseDisposalMethod` (`:754`) | source-verified |
| Predation feeds disease | Night disease roll | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` (`:1056-1075`) read by `src/farmbench/engine/livestock-tick.ts:1121-1134` | bedding, pests, uncollected carcasses and disposal method multiply introduction risk (clamped overall to 2) | source-verified |
| Night predation runs owner-only | Night pass | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advancePredationNight(next, seed)` (`labor-system.ts:552`), reached on the owner-only branch (`:643`) and the crew branch (`:1195`) | no `state.labour` requirement | source-verified |
| Housing/grazing risk | `manage_livestock action=shelter` | `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` | free-range/pasture/confinement change disease mortality, feed and welfare; `ranging` lowers disease housing risk to 0.4 in `advanceHerdDisease` (`:287`) | source-verified |

## Trace

`vaccinate` tool -> `recordCareTask`/`creditCareReserves` -> cold-chain draw -> `vaccinateHerd` -> `HerdState.vaccinations` -> Night `advanceHerdDisease` -> `vaccinationCoverageFor` -> `annualRisk` -> `dailyRisk` -> seeded infection draw -> quarantine stamp -> sale gate. `manage_predation hygiene` -> care ledger + `HerdState.predation` -> `predationIntroductionMultiplier` -> same disease roll. Every paid action has a persisted effect, and no paid task alone proves immunity.

## Verdict

Functional (source-verified). The prevention tree is wired end-to-end; only the recorded cold-chain roll can grant coverage.
