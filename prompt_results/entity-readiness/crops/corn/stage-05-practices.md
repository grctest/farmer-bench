# Stage 5 - Management practices: best and worst

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | plant/spray/till/fertilise work orders |
| Reachable | pass | machine, operator, seed, cash and window gates |
| Executed | pass | scheduler binds resources; completion settles state |
| Effective | pass | seedbed, downforce, calibration, header and cover effects mutate state |
| Observable | pass | activation view names the next enabling tool |
| Settled | pass | order-id-keyed postings settle once |
| Repeatable | pass | second season path shares the same handlers |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Seedbed establishment bonus only same-year | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor` | source-verified |
| Downforce outside band penalised | `src/farmbench/engine/crop-interventions.ts#downForceEstablishmentFactor` | source-verified |
| Spray efficacy from setup/scouting/drift | `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` | source-verified |
| No-till refuses a till order | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Blocked work stays recoverable | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
