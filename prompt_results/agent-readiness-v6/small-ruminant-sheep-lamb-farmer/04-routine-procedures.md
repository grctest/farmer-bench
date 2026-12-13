# Stage 4 - Routine procedures

Direct procedures and mustered herd-work sessions both exist; operator skill is state-derived, cash and qualification are gated, and complications are seeded and bounded.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Direct procedures | `manage_livestock` (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`) | `livestock` registry | `manageLivestockHusbandry` | `applyRoutineProcedure`: species allow-list, `operatorSkill >= minSkill`, dehorn/castrate require qualification, cash gate, seeded complication, bounded record list with sequence ids | - | `MAX_PROCEDURES_PER_HERD` 20; complication stamps withdrawal and follow-up day | Result names the code | Cost and complication cost posted | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`, `#ROUTINE_PROCEDURES`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | source-verified |
| Skill authority | Same | Same | Registry helper at `registry-livestock-husbandry.ts:1414` | `routineOperatorSkill(state, operatorId)` - owner 1, hired hand from `worker.skill`; caller `skill` echoed as `ignoredArgs` (`:1415`) | - | - | - | - | `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` | source-verified |
| Qualification | Same | Same | `routineProcedureQualified` | Requires the stockperson specialty seam for invasive procedures | - | - | `OPERATOR_NOT_QUALIFIED` | - | `src/farmbench/engine/routine-husbandry.ts:144-182` | source-verified |
| Mustered path | `manage_herd_work` (`schedule`, `trim`, ...) | `herdWorkToolEntries` | `scheduleHerdWorkDay`, `runHoofTrimSession`, `runWeighSession`, `runDrenchDecision` | Session records, completion gate, phase hour cap, overtime cost, per-phase chore cap | `advanceHerdWorkNight` | `MAX_HERD_SESSIONS` 24 | Alerts name the next action | Overtime cost | `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`, `#runHoofTrimSession`, `#runWeighSession`, `#advanceHerdWorkNight` | source-verified |

## Walk decision

- Neither path bypasses qualification (both route through the same procedure or session gates), and duplicates are bounded by the per-herd record list and session completion.
- Fully functional: **yes**.
