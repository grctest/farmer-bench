# Stage 4 — Routine procedures

Stage verdict: Fully supported by source — skill is state-derived, cash/qualification/complication gates are real, records are bounded, and direct and herd-work paths do not double-apply a procedure.

## Scope

`manage_livestock` dehorn/castrate/tag_id/hoof_trim/dental, `manage_herd_work` schedule/trim, and recovery paths.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`; `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | source-verified |
| Provider schema / fallback / aliases | procedure/action aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; caller `skill` ignored | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | routine procedures route through `applyRoutineProcedure` with state skill; herd-work schedules mustered sessions | source-verified |
| Engine mutation | `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill`, `#applyRoutineProcedure`, `#ROUTINE_PROCEDURES`; `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`, `#runHoofTrimSession` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 562) | source-verified |
| Persisted state / invariants | bounded procedure records; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | care status/due work in `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | cash cost per procedure; health/condition effects feed herd NAV | source-verified |

## Positive path

A qualified, paid procedure writes a bounded record and applies a seeded complication or success; a scheduled hoof-trim session completes when due and capacity allows (`runHoofTrimSession` marks `complete` and records a `foot_trim` care task).

## Negative / guard path

Caller-supplied `skill` is ignored; low-skill operators are refused; duplicate procedure/session completion returns `ALREADY_*`; `CAPACITY_EXCEEDED` and `NOT_YET_DUE` guard sessions. Species-denied procedures (e.g. hoof_trim on swine) reject.

## Source citations

- `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill`, `#applyRoutineProcedure`
- `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`, `#runHoofTrimSession`, `#herdWorkCompletionGate`, `#advanceHerdWorkNight`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`

## Findings

No stage-specific finding.
