# Stage 2 - Prevention (vaccination, health programme, predation/hygiene)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `husbandry_task task=vaccinate`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_predation {register, install, hygiene, dispose}` each registered once. |
| Reachable | pass | Requires a herd and cash; predation tools require a herd/barn. |
| Executed | pass | `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` records doses and efficacy; `src/farmbench/engine/predation.ts#checkBarnHygiene` and `#installPredatorControl` change barn risk; `#chooseDisposalMethod` settles disposal. |
| Effective | pass | `vaccinationCoverageFor` reduces infection risk; `predationIntroductionMultiplier` raises predator exposure when hygiene is poor; `advancePredationNight` runs from `createLaborSystem` even on owner-only farms.
| Observable / recoverable | pass | Alerts name missing vaccines/hygiene work; a paid task alone is not immunity (coverage and efficacy are read separately). |
| Settled / durable | pass | Vaccine and disposal costs post once; records persist.
| Repeatable / economical | pass | Booster cycles repeat. |

## Trace

- Tools as above.
- Engine: `vaccinateHerd`, `vaccinationCoverageFor`, `checkBarnHygiene`, `installPredatorControl`, `chooseDisposalMethod`, `advancePredationNight`.
- Night caller: labor system.
- Persisted state: vaccination records, barn hygiene, disposal.
- Observation/alert: disease risk and predation notices.
- Ledger/NAV: vaccine/disposal costs.
- Exact symbols as above.

## Notes

No defect found.
