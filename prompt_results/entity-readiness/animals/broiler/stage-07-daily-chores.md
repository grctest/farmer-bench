# Stage 07 — Daily management chores: best and worst

## Scope

Best practice is daily feed/water checks, bedding refresh, mortality pickup and a prompt vet response; worst is skipped chores, a wet bed or an unfilled waterer. Verify `ROUTINE_PROCEDURES` and `CARE_TASK_SPECS` include broiler-relevant tasks, that a Night caller runs chores through `advanceHerdDetail`, binding qualified worker/contractor capacity, that a skipped or blocked chore leaves a recoverable observable state, and that a care task cannot be claimed twice in a tick.

**Stage verdict: partially functional (source-verified).** The broiler chores and Night consumption exist; chores are agent-invoked (`perform_species_chore`/`manage_livestock`) rather than auto-scheduled through `advanceHerdDetail`, and the night pass runs in `advanceSpeciesChoresNight`, not `advanceHerdDetail`.

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Broiler-relevant care tasks exist | `manage_livestock action=feed` or `action=water`, `husbandry_task` (`perform_species_chore`) | `CARE_TASK_SPECS` | feed/water/bedding/clean/pen_cleaning/vet/dispose/mortality_pickup | `careStatus` via `get_herd_status` | care ledger, wages | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | source-verified |
| Poultry-specific chores exist | `perform_species_chore {herdId, choreId, operatorId}` | `performSpeciesChore` | `check_brooder`: sets `brooderTempC` + `lastBrooderCheck*`; `manage_litter`: `litterConditionPct += 20` + `recordCareTask('bedding')` | `speciesChoreAlerts` due/missed rows; `get_species_status` | `check_brooder` 900c, `manage_litter` 1,400c (cash) | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#performSpeciesChore` | source-verified |
| Routine procedures admit broilers | `manage_livestock action=pen_cleaning` (routine procedure) | `routineProcedure` | `pen_cleaning` allowed for `HOUSED_SPECIES` (includes broiler); `tag_id` includes `broiler` | due alert `pen_cleaning` | cost 1,200c | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |
| Qualified operator gate | `perform_species_chore` | `stockOperatorQualified` in the tool | rejects unqualified operator | `OPERATOR_NOT_QUALIFIED` with `manage_workforce` hint | none | `src/farmbench/tools/registry/species-husbandry.ts` | source-verified |
| Chore cost is charged | same | handlers | cash check before mutation | `INSUFFICIENT_FUNDS` | cash debit | `performSpeciesChore`, `routineProcedure` | source-verified |
| Cannot claim a chore twice in a tick | same | `performSpeciesChore` | per-tick chunk (`lastChoreId/Year/Day/Phase`) | `PRECONDITION_FAILED` (idempotent) | none | `performSpeciesChore` | source-verified |
| Night consumes chores/death | Night pass | `advanceSpeciesChoresNight` (called by `runNightDomainPasses`) | litter decay, brooder expiry after 7 d, low-litter health debit, missed-chore notices | `SPECIES_CHORE_MISSED` | n/a | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `src/farmbench/engine/labor-system.ts` | source-verified |
| Care-ledger staleness feeds tick health | tick | `beddingStalenessPenaltyPerDay` | `healthPenaltyPerDay` from `careStatus` | `careOverdueNotice` | n/a | `src/farmbench/engine/livestock-tick.ts` L570, `care.ts#careStatus` | source-verified |
| Night caller runs it through `advanceHerdDetail` | — | `advanceHerdDetail` | detail tick handles growth/SEIR, not chores | n/a | n/a | `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` | source-verified (negative) |

## Trace

- **Exposed:** `perform_species_chore` (domain `livestock`, M/A/E), `register_species_detail`, `get_species_status` (read-only, `*`), `manage_livestock` actions, `husbandry_task` (animal care) and the routine `manage_livestock` procedures.
- **Reachable:** after a herd exists, `perform_species_chore` is available in M/A/E; `performSpeciesChore` auto-registers the species detail seam when needed (`registerSpeciesDetail` is free). The operator must be qualified (`OWNER_ROUTINE_SKILL = 1`, or a worker with skill).
- **Executed:** `performSpeciesChore` stamps `lastChore*`, patches `brooderTempC`/`litterConditionPct`, records the care task and debits cash; `advanceSpeciesChoresNight` decays litter and expires the brooder check stamp.
- **Effective:** the brooder temp is read by `assessBrooder` within the 21-day window (health/mortality); low litter costs health nightly and lowers welfare; missed chores publish `SPECIES_CHORE_MISSED`; stale care-ledger bedding costs health in `advanceHerdForTick`.
- **Observable and recoverable:** `speciesChoreAlerts` publishes due/missed chores with `enablingTool` (`perform_species_chore choreId=...` or `register_species_detail`); observation publishes `brooder`/`litter` state; the rejection carries a hint; missed chores can be done late at the same cost.
- **Settled and durable:** chore stamps persist; the per-phase guard prevents double-claiming; the care ledger survives ticks (care ages) and is used by `careStatus`.
- **Repeatable:** the 7-day/14-day intervals reset on each paid chore; each new batch inherits the same mechanics.

## Findings

- **F-09 (Low, architecture note):** the Night caller for broiler chores is `advanceSpeciesChoresNight` in the labor system, not `advanceHerdDetail`; `advanceHerdDetail` only advances per-head growth/SEIR. The prompt's expectation of "runs them through `advanceHerdDetail`" is not met as worded, though the chore tick is live. No behavioural defect — document or re-point the wording.
- **F-10 (Low):** broiler chores are entirely agent-triggered; there is no scheduler/work-order path that binds a worker or contractor to a broiler chore (only the operator-skill check on direct calls and the herd-work chore-hours cap for `manage_livestock`). A missed chore is observable and recoverable, but no worker assignment is created.

## Regression scenarios

- **Positive:** `perform_species_chore {choreId:'check_brooder'}` on a day-0 flock -> 900¢ debited and `brooderTempC` equals the 33 °C target; `manage_litter` -> litter +20 and a `bedding` care task; `get_species_status` shows `due: 0`.
- **Negative:** a second `check_brooder` in the same phase -> `PRECONDITION_FAILED`; an unqualified operator -> `OPERATOR_NOT_QUALIFIED`; 14 nights without `manage_litter` after the last one -> litter decays and `SPECIES_CHORE_MISSED` notice appears; `perform_species_chore {choreId:'check_brooder'}` on a sheep herd -> `WRONG_SPECIES`.
