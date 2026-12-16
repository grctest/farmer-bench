# Stage 3 - Diagnostics (run_herd_diagnostic)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `run_herd_diagnostic {kind, operatorSkill?}` via `herdHealthToolEntries`. |
| Reachable | pass | Requires a herd with a scheduled task of that kind; `TASK_NOT_DUE` is returned with `nextDueDay` unless `allowEarly`. |
| Executed | pass | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` gates skill against `profile.minSkill`, charges `profile.costCents`, draws a seeded result, and persists it. |
| Effective | pass | Caller `operatorSkill` is replaced by the engine's `routineOperatorSkill` at the handler boundary (resolved PHH-4); a vet-assistant certification is required for `vaccinate`/`preg_check` when certifications are supplied. |
| Observable / recoverable | pass | Results are persisted on the task; a repeat call after completion observes the interval gate. |
| Settled / durable | pass | Veterinary cost posts once per accepted run through the ledger. |
| Repeatable / economical | pass | Noisy results are seeded per herd/kind/day. |

## Trace

- Tool: `run_herd_diagnostic`.
- Registration: `herdHealthToolEntries`.
- Handler: `runHealthDiagnostic` with engine skill and certifications.
- Engine mutation: task result/status, health effects.
- Night caller: herd disease tick consumes health.
- Persisted state/invariants: programme task records.
- Observation/alert: results in status and alerts.
- Ledger/NAV: `veterinary` debit.
- Exact symbols: `runHealthDiagnostic`, `routineOperatorSkill`, `taskIsDue`, `VET_ASSISTANT_CERTIFICATION`.

## Notes

No defect found. The diagnostic outputs feed `healthCoverageRiskFactor` and disease progression (stage 6).
