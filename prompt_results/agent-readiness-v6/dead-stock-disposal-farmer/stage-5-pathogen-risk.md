# Stage 5 — Pathogen risk

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do disposal method and hygiene factors feed disease introduction, plus deadstock sale rejection and recovery?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` (line 1032), `#advancePredationNight` (line 868), `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Disease draw | `annualRisk = 0.02 * housingRisk * (0.5 + density) * (1 - vaccinationCoverage) * programmeMultiplier * max(1, introductionMultiplier)`, converted to a nightly hazard |
| Deadstock sale | `DEADSTOCK_NOT_SALEABLE` from the sale gate / animal-care path; a paid disposal retires dead rows so the gate clears
| Movement | deaths enter `herd.movements` |
| Persisted state | herd disease state, dead rows, notices
| Ledger/NAV | mortality write-off; no outlet pays for deadstock
| Invariant | `assertPredationState`, `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (method/hygiene raises introduction risk); Observable pass; Settled pass; Repeatable pass.
