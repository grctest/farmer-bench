# Stage 5 - Health and biosecurity: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | treat/vaccinate via `manage_livestock`; vet via `callVetLivestock` | source-verified | pass |
| Reachable | `recordTreatment` persists; `withdrawalTicksRemaining = max(0, start + withdrawal - currentTick)` gates sales | source-verified | pass |
| Executed | `advanceHerdDisease` advances infection; `herdWelfare` aggregates the index | source-verified | pass |
| Effective | HPAI: natural draw enabled for broilers at `POULTRY_HPAI_ANNUAL_RISK` 0.001/yr; operator `report_disease` remains the reliable path | source-verified | pass |
| Observable | Clinical-sickness flag and `CLINICAL_SICK_CODE`; sale gate codes name the block | source-verified | pass |
| Settled | Vet fee from freshly posted ledger (documented); depopulation indemnity not executed | historical / not re-probed | unproven |

**Verdict.** Partial. Withdrawal and disease are enforceable at source; the catastrophe settlement was not executed.
