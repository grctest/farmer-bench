# Stage 1 — Orientation

## Stage verdict

Partially functional. Health/herd/observation tools are registered and expose schedules, due work, results, coverage, care ages, fridge state and disease/quarantine; no runtime replay of the status envelopes was executed (source-verified; runtime not re-probed).

## Scope

Verify `get_herd_health_status`, `get_herd_status` and `get_observation`: task schedules, due/overdue work, results, programme coverage, care ages, fridge state, disease/quarantine and enabling tools.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_herd_health_status`/`schedule_health_programme`/`run_herd_diagnostic` in `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; `get_herd_status` in `foundationToolEntries`; `get_observation` in `observeToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `herdId`, `kind`, `task`, `operatorSkill` keys; in `CORE_TOOL_ARGUMENTS` at `src/farmbench/providers/prompt.ts:127-129`. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; livestock-only availability via `availableToolsForState`. | source-verified |
| Handler | `herdHealthToolEntries` invokes. | source-verified |
| Engine mutation | Read-only; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`, `#herdHealthAlerts`; `#healthProgrammeCoverage`. | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | `herd.healthProgramme`, `extendedSystems.herdWork`, disease/quarantine; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `herdHealthAlerts`, `observe-alerts.ts`. | source-verified |
| Ledger / NAV / scoring | None for reads. | source-verified |

## Positive path

The agent reads herd-health status to see due tasks, results, programme coverage, fridge excursions and disease/quarantine before scheduling work.

## Negative / guard path

Read tools do not mutate state; unknown herd returns a specific code. No defect confirmed.

## Citations

`src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; `src/farmbench/providers/prompt.ts:127-129`; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`, `#herdHealthAlerts`; `src/farmbench/engine/observe-alerts.ts`.

## Stage findings

Earlier missing cheat-sheet entries (PHH-10) are closed in current source (source-verified).
