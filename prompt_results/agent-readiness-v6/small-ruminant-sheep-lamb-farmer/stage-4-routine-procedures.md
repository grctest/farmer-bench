# Stage 4 - Routine procedures

Verdict: **Fully functional**.

Goal: dehorn/castrate/tag/hoof trim/dental through `manage_livestock`, with state-derived operator skill, cash gates, seeded complications, bounded records, and parity with mustered `manage_herd_work`.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Procedure table | `ROUTINE_PROCEDURES` (`src/farmbench/engine/routine-husbandry.ts:36`), `RoutineProcedureId` (`:102`), `procedureAllowsSpecies` (`:105`) | source-verified |
| Operator skill | `routineOperatorSkill` (`:122`), `stockOperatorQualified` (`:141`), `OWNER_ROUTINE_SKILL` 1 (`:115`), specialty `stockperson` (`:118`), certification `livestock_safety` (`:119`) - derived from worker seam, not caller | source-verified |
| Apply | `applyRoutineProcedure` (`:210`) gates on skill/cash, posts cost, rolls a complication on the `husbandry.routine` stream, appends a bounded record | source-verified |
| Bounds | `MAX_PROCEDURES_PER_HERD` 20 (`:180`), `COMPLICATION_WITHDRAWAL_DAYS` 14 (`:182`) | source-verified |
| Direct handler | `MANAGE_LIVESTOCK_ACTIONS` dispatch through the husbandry layer (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:77`) | source-verified |
| Mustered path | `manage_herd_work` (`src/farmbench/tools/registry/herd-work.ts:92`, phase `M/A/E`) dispatches `scheduleHerdWorkDay` (`herd-work.ts:274`) and `runHoofTrimSession` (`:436`); the session is consumed by `manage_livestock` at `registry-livestock.ts:314` | source-verified |
| Shared gate | both paths call the same skill/qualification helpers, so neither bypasses the other | source-verified (shared helper imports) |
| Night | `advanceHerdWorkNight` (`herd-work.ts:617`) from `src/farmbench/engine/labor-system.ts:547` | source-verified |

## Gate results

- Exposed: pass - direct action and `manage_herd_work` both registered.
- Reachable: pass - cash + qualified operator.
- Executed: pass - one procedure record per call, session consumption once.
- Effective: pass - caller `skill` is not authoritative; complications and withdrawal persist.
- Observable: pass - records and alerts.
- Settled/durable: pass - bounded per-herd records survive ticks.
- Repeatable: pass - cap of 20 prevents unbounded records.

No findings at this stage.
