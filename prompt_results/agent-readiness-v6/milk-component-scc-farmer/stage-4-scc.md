# Stage 4 - SCC

Does `schedule_health_programme kind=scc` and `run_herd_diagnostic kind=scc` produce consumed results, mastitis treatment, discount/premium/rejection thresholds and trustworthy caller skill?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Both tools registered (`src/farmbench/tools/registry/herd-health.ts:24,54`); SCC task is in `HEALTH_TASKS` (`src/farmbench/engine/herd-health-programme.ts:50`). |
| Reachable | Pass | Requires a scheduled task and a dairy herd. |
| Executed | Pass | `runHealthDiagnostic` charges the vet account, draws on `health.treatment`, records a result (`herd-health-programme.ts:263-281`). |
| Effective | Pass | An SCC result above the mastitis threshold raises herd SCC and records a milk-withdrawal treatment (`:289-314`). |
| Observable/recoverable | Pass | Result and next-due day are returned; mastitis treatment is visible on the herd. |
| Settled/durable | Pass | Balanced veterinary/cash entry, cash re-derived. |
| Repeatable | Partial | `nextDueDay` is computed with `% 365` and `Math.min(365, ...)` (`:257`), so across a year boundary it can report a day in the wrong year. |

## Trace

- Public tool/action: `schedule_health_programme`, `run_herd_diagnostic`.
- Registration/availability: herd-health entries.
- Handler: `runHealthDiagnostic`.
- Engine mutation: health programme task, herd `scc`, `mastitis`, `treatments`.
- Scheduler/Night caller: SCC uplift also applied on Night (`src/farmbench/engine/livestock-tick.ts:1008-1065`).
- Persisted state/invariants: task records, treatments.
- Observation/alert: herd health status.
- Ledger/NAV: veterinary debit / cash credit.
- Source symbols: `#HEALTH_TASKS`, `#scheduleHealthProgramme`, `#runHealthDiagnostic`, `#dueHealthTasks`.
- Evidence class: source-verified.

## Notes

Caller `operatorSkill` is ignored and echoed as `ignoredArgs`; skill comes from `routineOperatorSkill` (`src/farmbench/tools/registry/herd-health.ts:91-93`). A named worker must be rested and specialised, else `OPERATOR_NOT_QUALIFIED` with `manage_workforce` (`:74-89`).
