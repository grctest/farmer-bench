# Stage 4 - Feeding and health

Goal: TMR mixing, feed/water/minerals/treat/vet, health programmes, herd work days, routine procedures; ration phases, reserve cover, BCS, cold chain, withdrawal, resistance, biosecurity, movement certificates, standstill recovery.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `mix_tmr`, `manage_livestock` care actions, `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work`, routine-procedure actions | committed-artifact |
| Reachable | pass | herd-gated; diagnostics need a due task, skill, cash | committed-artifact |
| Executed | pass | `evaluateRation`/`rationSwitchPenalty` in the ration path; `runHealthDiagnostic` posts a balanced entry and derives cash from the ledger | committed-artifact |
| Effective | pass | `herdSufficiency` scales production by the lower of feed/water sufficiency; withdrawal gates sale; `healthCoverageRiskFactor` halves risk at full coverage | committed-artifact |
| Observable / recoverable | pass | `CLINICAL_SICK_CODE`, withdrawal countdown, BCS trend; refusal codes name the remedy | committed-artifact |
| Settled / durable | pass | treatment/vet fees once per task; vaccination bounded to five records | committed-artifact |

## Trace

- Tools: `mix_tmr`, `manage_livestock` (`feed/water/minerals/treat/call_vet`), `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work`, `husbandry_task`.
- Owner symbols: `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#rationSwitchPenalty`; `herd-health-programme.ts#runHealthDiagnostic`; `livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`.
- Night caller: labour-system domain passes; herd tick.
- Invariants: `assertLivestock`, health episode bounds.
- Ledger: veterinary, wages, feed inventory.

## Findings

None confirmed.
