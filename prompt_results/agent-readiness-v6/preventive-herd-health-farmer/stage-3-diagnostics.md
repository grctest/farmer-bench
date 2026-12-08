# Stage 3 - Diagnostics

`run_herd_diagnostic kind=...` runs one scheduled diagnostic or vaccination, charging the
veterinary account and recording a bounded noisy result.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | One entry (`src/farmbench/tools/registry/herd-health.ts:51-133`); args `herdId|herd_id`, `kind|task`, `operatorId|operator_id`, `allowEarly`. |
| Reachable | Pass | Herd present; task must have been scheduled first (`herd-health-programme.ts:241-243`). |
| Executed | Pass | Due gate (`taskIsDue`) returns `TASK_NOT_DUE` with `nextDueDay` unless `allowEarly` (`herd-health-programme.ts:244-259`). |
| Effective | Pass | Persists `status: complete`, `lastDone*`, bounded `result` (`:275-281`); SCC path writes mastitis + treatment (`:290-315`). |
| Observable | Partial | Notice `HEALTH_DIAGNOSTIC` appended (`:381-391`); result returned. A failed cold-chain vaccination still reports `vaccineEffective:false` (stage 4). |
| Settled | Pass | Balanced veterinary/cash entry (`:364-380`); cash recomputed from the ledger (`:398-401`). |
| Repeatable | Partial | Repeat is gated by the interval; `allowEarly` permits an early retry (see PHH-A). |

## Trace

- Tool/schema: `run_herd_diagnostic` (`herd-health.ts:56`).
- Registration/availability: `herd-health.ts:60-61`.
- Handler: `runHealthDiagnostic` (`herd-health-programme.ts:211`), invoked at `herd-health.ts:96`.
- Skill authority: caller `operatorSkill` is ignored; `routineOperatorSkill(state, operatorId)`
  supplies the value (`herd-health.ts:91-93`, `routine-husbandry.ts:125`). Certifications are read
  from the named worker for `vaccinate`/`preg_check` (`herd-health-programme.ts:234-240`).
- Engine mutation: herd health task + optional SCC/mastitis/treatment + optional vaccination
  (`:275-357`).
- Scheduler/Night caller: task list read nightly by `dueHealthTasks` through the observation view.
- Persisted state/invariants: task cap and result bounds (`invariants-extra.ts:567-586`).
- Observation/alert: notice + `herdHealthAlerts` (`herd-health-programme.ts:469`).
- Ledger/NAV: veterinary debit / cash credit (`:364-380`).
- Source symbols: `runHealthDiagnostic` `src/farmbench/engine/herd-health-programme.ts:211`,
  `HEALTH_TASKS` `src/farmbench/engine/herd-health-programme.ts:24`.
- Evidence class: source-verified.

## Downstream consumers of diagnostic output

- `scc` -> mastitis flag + `recordTreatment` (`herd-health-programme.ts:290-315`) - live.
- `fec` -> drench decision input via `derivedFec` (`src/farmbench/tools/registry/herd-work.ts:25-76`).
- `preg_check` / `lameness_score` -> stored and readable only; the breeding pregnancy-check tool
  reads breeding state, not the task result. This is advisory telemetry, not a defect, because no
  treatment or sale action is advertised for those results.
- `vaccinate` -> `vaccinateHerd` when the cold-chain roll succeeds (`:323-356`).

## Finding

**PHH-A (Medium)** - a cold-chain-failed vaccination still stamps the task complete for a full
interval and charges full price. See [findings-and-fixes.md](findings-and-fixes.md#phh-a).

**NEW-03 (Low, enhancement pass)** - the `TASK_NOT_DUE` `nextDueDay` is `(lastOrdinal + interval) %
365`, so a due date in the next crop year is reported without its year and is indistinguishable
from a past day in the current year. See [findings-and-fixes.md](findings-and-fixes.md#new-03).
