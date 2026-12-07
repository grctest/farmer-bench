# Stage 4: Feeding and health

Ration mixing/feeding, minerals, treatment, vet calls, health programmes and routine procedures.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `mix_tmr`, `manage_livestock feed|water|minerals|treat|call_vet`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work`, routine `dehorn|castrate|tag_id|hoof_trim|dental`. |
| Reachable | Partial | Cash/skill/certification gates documented; not re-traced. |
| Executed | Verified (symbol) | `engine/livestock-ration.ts#evaluateRation`, `engine/herd-health-programme.ts#runHealthDiagnostic`. |
| Effective | Partial | `rationSwitchPenalty`, `weightAtAgeKg`, `reserveCoverageDays`, `dailyMortality` are persisted-state driven. |
| Observable | Verified (doc) | Due health tasks, coverage %, high severity past 30 days overdue. |
| Settled | Partial | Veterinary/cash balanced entries; `runHealthDiagnostic` re-derives cash from the posted ledger. |
| Repeatable | Verified (doc) | `MAX_HEALTH_TASKS_PER_HERD` = 12; vaccine interval 30 days. |

## Trace

- Public tool/action: feeding/health actions above.
- Registration/availability: livestock husbandry and herd-work groups.
- Handler: `registry-livestock-husbandry.ts#manageLivestockHusbandry`.
- Engine mutation: ration seam, treatment records, withdrawal, vaccine records.
- Scheduler/Night caller: health programme and ration in the Night tick; `createLaborSystem`.
- Persisted state/invariants: `healthProgramme` seam, treatment records, range ledger.
- Observation/alert: `herdHealthAlerts`, `dueHealthTasks`.
- Ledger/NAV: veterinary/labour/cash.
- Source symbol: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`.
- Evidence class: source-verified symbols + committed-artifact.

## Verdict

Partially functional. Ration and health authorities are present and state-driven; full feed→health→withdrawal recovery was not executed.
