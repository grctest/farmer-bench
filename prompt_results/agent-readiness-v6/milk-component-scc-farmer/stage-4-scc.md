# Stage 4 — SCC

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc`, result consumption, mastitis treatment and discount/premium/rejection thresholds work without trusting caller skill?

## Trace

| Element | Value |
|---|---|
| Public tools | `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_dairy action=treat_mastitis` |
| Registration | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (94.1-94.3) |
| Engine | `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS` (SCC 800c/30 days/skill 0.6), `#scheduleHealthProgramme`, `#runHealthDiagnostic` (skill then due then cash; measured SCC > 250k records mastitis + treatment withdrawal), `#dueHealthTasks`
| Skill | Operator skill from state, not caller; `VET_ASSISTANT_CERTIFICATION` for vaccination/pregnancy checks where certifications are passed |
| Mastitis | `src/farmbench/engine/dairy-operations.ts#mastitisRiskFromMissedMilking`, `#mastitisRiskFromBedding`, `#mastitisSccUplift`; paid `treat_mastitis` clears cases and raises SCC once per phase and posts withdrawal
| Pricing | `milkSccDiscountFactor`, `CALIBRATED_DAIRY` SCC bands (premium/penalty/rejection), `sccPriceAdjustmentCentsPerCwt`
| Persisted state | health programme tasks, herd SCC, treatments
| Observation/alert | due tasks, high SCC notices, withdrawal clocks
| Ledger/NAV | diagnostic fee and treatment cost post; milk value changes
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
