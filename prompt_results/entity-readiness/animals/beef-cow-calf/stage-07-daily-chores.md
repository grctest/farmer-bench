# Stage 7 — Daily management chores: best and worst

## Scope

Daily feed/water/mineral/pasture moves/health observation plus seasonal dehorn,
castrate and tag routines; scheduler/Night binding; blocked chores recoverable;
a routine cannot be claimed twice in a tick.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Care task specs | `care.ts#CARE_TASK_SPECS` defines feed, water, bedding, clean, pen_cleaning, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose, milking, tank_check, breeding, pond — with hours, costs, health deltas and duty ids. | source-verified |
| Routine procedures | `routine-husbandry.ts#ROUTINE_PROCEDURES` includes `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `pen_cleaning`; all but `pen_cleaning` explicitly list `beef_cow_calf` in `allowedSpecies`. | source-verified |
| Skill/cash gating | `applyRoutineProcedure` gates `operatorSkill < minSkill` (`SKILL_TOO_LOW`), quality-specialty for dehorn/castrate (`OPERATOR_NOT_QUALIFIED`), and `state.finance.cashCents < costCents` (`INSUFFICIENT_FUNDS`). | source-verified |
| Double-claim guard | Tool path (`routineProcedureHusbandry`) rejects a second same-year/day procedure with `PRECONDITION_FAILED`; care tasks use `careTaskClaimedThisTick` (`care.ts:478`) and `recordCareTask` refuses a repeat. | source-verified |
| Worker/contractor binding | `husbandry_task` and `manage_livestock` charge crew hours via `herd-work.ts#recordDirectHerdChore`/`herdChoreOvertimeCostCents`; skills resolve from state (`routineOperatorSkill`), not caller labels (caller `skill` is echoed ignored). | source-verified |
| Night path | `advanceHerdForTick` applies the day's husbandry effects; `advanceHerdDetail` advances per-head growth/health; `createLivestockSystem` runs on every tick. | source-verified |
| Blocked chore state | Blocked procedures return specific codes (`SKILL_TOO_LOW`, `INSUFFICIENT_FUNDS`, `OPERATOR_NOT_QUALIFIED`, `SPECIES_NOT_ALLOWED`) and leave state unchanged; the tool adds an enabling tool hint where one exists. | source-verified |
| Distinct dehorn/castrate/tag ids | `ROUTINE_PROCEDURES` keys are `dehorn`, `castrate`, `tag_id` (not collapsed aliases); `allowedSpecies` includes `beef_cow_calf`. | source-verified |

## Notes

- The prompt's "best practice" of daily feed/water checks maps to
  `manage_livestock action=feed|water` and `husbandry_task`; the care ledger
  remembers last-done dates so skipped chores are observable (`careStatus`).
- `parturition (assist)` exists as a calving chore but is inert against
  dystocia (see stage 5 / F-01).

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (`manage_livestock`, `husbandry_task`) | pass | source-verified |
| Reachable (skills, cash, species) | pass | source-verified |
| Executed (handler → engine; Night tick) | pass | source-verified |
| Effective (health/welfare/procedure records) | pass (assist seam inert, F-01) | source-verified |
| Observable / recoverable (codes, care ledger) | pass | source-verified |
| Settled / durable (dedupe per tick/day; ledger cost) | pass | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified as implemented.

