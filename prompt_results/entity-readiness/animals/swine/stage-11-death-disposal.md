# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Mortality removes head/value; disposal is priced; dead stock cannot be sold. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Cohort mortality rate and value write-down | `src/farmbench/engine/livestock-health.ts:235-247`, `:228-233` | source-verified |
| Deadstock sale code | `src/farmbench/engine/livestock-cohorts.ts:74-79`, `:1525-1537` | source-verified |
| Disposal methods with cost | `src/farmbench/engine/predation.ts:130-159`, `:519-551` | source-verified |
| Hygiene mortality/introduction multiplier | `predation.ts:718-737` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_predation action=dispose`, `husbandry_task action=dispose`.
- **Handler / engine mutation.** Mortality reduces head and writes down value; disposal posts fee and stamps care; disease/quarantine persists.
- **Night caller.** `advancePredationNight`, `advanceHerdDisease`, cohort death draws.
- **State + invariants.** Death movement ledger; `DEADSTOCK_NOT_SALEABLE`; non-negative head.
- **Observation / alert.** Kill/injury and disease notices with enabling tools.
- **Ledger / NAV.** Disposal cost and mortality write-down.
- **Exact source symbols.** `herdValueAfterMortality` `livestock-health.ts:228`; `chooseDisposalMethod` `predation.ts:519`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Failed biosecurity response is durable (disease `daysRemaining` decays nightly, not silent recovery). Pass source-verified.
- ASF trace-back overdue failure cannot be produced — SW-01 (High, see stage 5).
- Rollback for sale after death: `saleGateForHerd` dead check runs first (`:1525-1537`). Pass.
