# Stage 4 — SCC (partially functional)

SCC diagnostics mutate herd truth and stamp a mastitis withdrawal; thresholds differ across diagnostic, welfare and pricing modules.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `runHealthDiagnostic` `src/farmbench/engine/herd-health-programme.ts:200`; `HEALTH_TASKS` :22 |
| Reachable | Pass | source-verified | `src/farmbench/tools/registry/herd-health.ts:96` derives skill via `routineOperatorSkill`, ignores caller `operatorSkill`, forwards worker certifications |
| Executed | Pass | source-verified | draw on `health.treatment` stream; `result = round(draw*100)/100` for diagnostics |
| Effective | Pass | source-verified | `measuredScc = round(80+result*420)`; `mastitis = measuredScc > 250`; `scc = mastitis ? mastitisSccUplift(...) : measuredScc`; herd `scc`/`mastitis` mutated; mastitis treatment withdrawal `ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours/24*4` ticks |
| Observable | Pass | source-verified | result recorded on `healthProgramme.tasks` |
| Settled | Pass | source-verified | balanced veterinary/cash posting |
| Repeatable | Pass | source-verified | seeded |

## Trace

`milkSccDiscountFactor` discounts at 200/400/1000 (`dairy-operations.ts:568`), `herdWelfare` scores at 200/400, `milkAndBlock` rejects at `sccLimit:400`, while the diagnostic flags mastitis at 250. These are distinct published numbers with no one table; the agent must infer them from separate docs.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Diagnostic mutates SCC | source-verified | `herd-health-programme.ts#runHealthDiagnostic` :~285-305 |
| Caller skill ignored | source-verified | `tools/registry/herd-health.ts:91-94` |
| Multiple SCC thresholds | source-verified | `dairy-operations.ts:568`, `livestock-welfare.ts:~150`, `dairy-operations.ts:461` |

Finding: MC-03. No runtime probe.
