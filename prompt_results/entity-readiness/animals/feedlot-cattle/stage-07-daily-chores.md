# Stage 07 — Daily management chores (best and worst)

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `CARE_TASK_SPECS` includes feed, water, bedding, clean, pen_cleaning, vaccinate, deworm, foot_trim, inspect, vet, dispose with hours/cost/health delta | source-verified | `engine/care.ts#CARE_TASK_SPECS` | Pass |
| Exposed | `ROUTINE_PROCEDURES` admits `feedlot` for dehorn/castrate/tag_id/hoof_trim/dental and pen_cleaning (housed-species list) | source-verified | `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | Pass |
| Executed | `perform_husbandry_task` / `husbandry_task` runs a chore and records a care ledger stamp | source-verified | `tools/registry/animal-care.ts` husbandry_task handler; `recordCareTask` | Pass |
| Executed | `pen_cleaning` is a paid procedure that stamps care, once per tick via `careTaskClaimedThisTick` | source-verified | `routine-husbandry.ts#applyRoutineProcedure` (lines ~235, 364-366) | Pass |
| Executed | `careStatus` surfaces due/neglected feed, water, bedding, vet and inspection work | source-verified | `care.ts#careStatus`; `get_herd_status` observation | Pass |
| Executed | Skipped/blocked chore costs health via `careStatus(...).healthPenaltyPerDay` in `finalizeHerdTick` | source-verified | `livestock-tick.ts:574-580, 592` | Pass |
| Executed | `herdDiscipline` penalises an unmanaged ration/microclimate; a skipped feed leaves no reserve and blocks production/gain | source-verified | `livestock-husbandry.ts#herdDiscipline`; `live tick` reserve draw | Pass |
| Executed | A chore cannot be double-claimed in a tick or phase | source-verified | `care.ts#careTaskClaimedThisTick`; `bean`/`onceKey` guards | Pass |
| Executed | Chore capacity bound: first N chores per phase free, extra priced as overtime via `herdChoreOvertimeCostCents` | source-verified | `herd-work.ts#HERD_CHORE_PHASE_CAP`; `herdChoreOvertimeCostCents` | Pass |
| Executed | `scheduler`/Night callers run the chore/work-order path | source-verified | `engine/scheduler/index.ts#createSchedulerSystem` (in canonical order); `labor-system.ts` | Pass |
| Executed | `predationRisk` feeds `advancePredationNight` (labor system) and pen hygiene decay | source-verified | `predation.ts#predationRisk`; `labor-system.ts:571`; `predation.ts#advancePredationNight` | Pass |
| Effective | Veterinary response settles via ledger (see stage 5) | source-verified | `call-vet.ts` | Pass |
| Observable | Overdue pen cleaning raises a `pen_cleaning` alert naming the enabling action | source-verified | `species-husbandry.ts` (lines ~694-698) | Pass |
| Effective | Pen condition / bedding (mud) modifies gain without a predation seam | source-verified | `penConditionGainFactor` | **Fail — FL-05** |

## Trace

- Daily chores: `manage_livestock` / `husbandry_task` (animal-care registry) →
  `performHusbandryTask` → `recordCareTask` writes `herd.care.last*Day` and a
  bounded `recentTasks` list. The task's health effect is applied once.
- Scheduler path: `runScheduler` in the `scheduler` tick slot; routine care uses
  the direct phase chore allowance (`HERD_CHORE_PHASE_CAP`, overtime cost after).
- Night: `finalizeHerdTick` subtracts `beddingStalenessPenaltyPerDay` and
  `careStatus(herd, clock).healthPenaltyPerDay` (when tick reserves are absent)
  from `adjustedHealthPct`; `careOverdueNotice` publishes the reason.
- Predation/pen risk: `manage_predation action=register` opts a herd into the
  seam; `advancePredationNight` (called from `labor-system.ts` Night pass)
  decays `beddingConditionPct` by 1.5/night and rolls `predationRisk`.
- Barn hygiene: `manage_predation action=hygiene_round` restores bedding and
  re-rolls pests.

## Gap

**FL-05 (Medium)** — the mud/dirty-pen gain penalty is dormant for a feedlot
that never registers the optional predation seam; without registration
`penConditionBand` always reads `clean`.

## Verdict

**Fully functional** for care tasks, procedure gating, double-claim guards,
scheduler/Night wiring and overdue observability; the pen-condition gain leg
remains opt-in (FL-05).
