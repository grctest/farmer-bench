# Stage 4 — SCC

## Stage verdict

Partially functional. SCC gates block collection and sale at identical thresholds and SCC discounts reach cash, but the SCC diagnostic records a number without changing herd SCC or treating mastitis, trusts caller skill, and can be repeated without a due check (source-verified; runtime not re-probed).

## Scope

Trace `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc`, result consumption, mastitis treatment, discount/premium/rejection thresholds and caller skill trust.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `schedule_health_programme`/`run_herd_diagnostic` at `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (phase `M/A/E`, prerequisite livestock). | source-verified |
| Provider schema / fallback / aliases | Fallbacks admit `herdId`, `kind`/`task`, `operatorSkill`; `isHealthTaskKind('scc')` succeeds via `HEALTH_TASKS.scc`. | source-verified |
| Dispatcher validation | `validateToolArgs`; unknown task → `UNKNOWN_TASK`. | source-verified |
| Handler | `registry/herd-health.ts:30-82` reads `operatorSkill` via `numberArg(input,'operatorSkill',1)` and passes it to `runHealthDiagnostic`. | source-verified |
| Engine mutation | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` (:85-132) stores a bounded `HealthTaskRecord`; `#runHealthDiagnostic` (:135-259) checks skill/cash, draws `health.treatment`, stores `result`, posts a veterinary charge and appends a notice. No `herd.scc` write and no mastitis treatment. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/observe-alerts.ts` surfaces `dueHealthTasks`/`herdHealthAlerts`; no Night consumer of diagnostic results. | source-verified |
| Persisted state / invariants | `healthProgramme.tasks` bounded at 12 (`MAX_HEALTH_TASKS_PER_HERD`); invariant hub validates task shape via `invariants-extra.ts`. | source-verified |
| Observation | `get_herd_health_status` returns tasks/due/coverage; `get_herd_status.scc` shows the persisted cell count. | source-verified |
| Ledger / NAV / scoring | Veterinary charge via `postLedgerEntry`; price effect only through the state-derived SCC multiplier at sale. | source-verified |

## Positive path

Scheduling `scc` and running a high-skill diagnostic charges 800 cents and stores a 0–1 result; a herd with SCC above 400 is blocked at collect/sale with `SCC_DUMPED` and a low SCC earns a premium through `milkSettlementMultiplier`.

## Negative / guard path

Low skill → `SKILL_TOO_LOW` when the caller supplies a value below 0.6; low cash → `INSUFFICIENT_FUNDS`; unscheduled task → `UNKNOWN_TASK`. Default callers always pass the floor (MC-01), and repeated runs are allowed (MC-03).

## Citations

`src/farmbench/tools/registry/herd-health.ts:22-83`; `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, `#runHealthDiagnostic`, `#scheduleHealthProgramme`, `#taskIsDue`; `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier`; `src/farmbench/tools/livestock/registry-livestock.ts:721-744`.

## Stage findings

- **MC-01 — High:** diagnostic result is advisory-only (`result` recorded, never applied to `herd.scc`/mastitis) and `operatorSkill` is caller-supplied with default 1, bypassing the 0.6 floor advertised by `HEALTH_TASKS.scc`.
- **MC-03 — Medium:** `runHealthDiagnostic` checks task existence, skill and cash but never `taskIsDue`, so the same SCC task can be run repeatedly with a fresh veterinary charge each time.
