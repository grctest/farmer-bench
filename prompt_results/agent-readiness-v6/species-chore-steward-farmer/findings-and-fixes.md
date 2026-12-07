# Findings and fixes - species-chore steward farmer

Evidence classes: source-verified (file:line), committed-artifact,
runtime-probed (none), historical. Severity per brief rubric.

## Ranked findings

### F1 - High - `mortality_pickup` is not usable on "any registered species"

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`,
  `#detailKindFor`.
- Why: the tool description advertises `mortality_pickup (any registered
  species, once per day)` (`src/farmbench/tools/registry/species-husbandry.ts:48`),
  but `performSpeciesChore` first resolves `detailKindFor(herd.speciesId)` and
  returns `WRONG_SPECIES` when it is null (`species-husbandry.ts:288-289`).
  That mapping only covers layer/broiler, sheep/doe/goat and dog/guardian_dog
  (`:265-272`). A dairy, beef, swine or feedlot herd therefore cannot pick up
  mortality despite the advertised capability.
- Exact fix: in `performSpeciesChore`, special-case `mortality_pickup` before
  the `detailKindFor` null check (or extend the branch to accept any herd id
  and use a neutral detail kind), and keep the species gate for the other
  chores.
- Regression, positive: a dairy herd with a registered detail performs
  `mortality_pickup` and receives `OK` with a `labor`/`cash` ledger post.
- Regression, negative: a dairy herd calling `hoof_check` still receives
  `WRONG_SPECIES`, and a second `mortality_pickup` on the same day returns
  `PRECONDITION_FAILED`.

### F2 - Medium - `perform_species_chore` requires an undocumented qualified operator

- Evidence: source-verified.
- File/symbol: `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`
  (`perform_species_chore`), `src/farmbench/engine/routine-husbandry.ts#stockOperatorQualified`.
- Why: the handler rejects with `OPERATOR_NOT_QUALIFIED` unless
  `stockOperatorQualified(state, operatorId)` is true (`species-husbandry.ts:55-67`),
  but the tool description and schema do not mention `operatorId` or a
  qualification requirement. An agent that follows the description is
  rejected.
- Exact fix: document `operatorId` and the qualification requirement in the
  `perform_species_chore` description, and include `enablingTool` (already
  returned) plus the required skill in the rejection payload.
- Regression, positive: with a qualified operator, a chore returns `OK`.
- Regression, negative: with a missing or unqualified operator, the call
  returns `OPERATOR_NOT_QUALIFIED` with `enablingTool: 'manage_workforce'` and
  no ledger or herd mutation.

### F3 - Medium - direct labour debit bypasses work-order capacity

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  (ledger block `:538-554`).
- Why: the chore posts a `labor` debit directly instead of creating a work
  order or checking crew capacity (`:538-554`). The tool is therefore a
  capacity bypass: unlimited chores can be paid in one phase as long as cash
  covers them.
- Exact fix: route the chore cost through the scheduler/work-order capacity
  check used by other labour actions, or document the direct-charge exception
  in the tool description and cap chores per phase.
- Regression, positive: with no free crew, the chore either queues an order
  or returns a capacity code.
- Regression, negative: with free crew, the chore posts once and consumes the
  expected hours.

### F4 - Medium - guardian walk needs an undocumented predation opt-in first

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  (`:453-481`), `src/farmbench/engine/predation.ts#assignGuardian` (`:327-329`),
  `#guardianWalkReduction` (`species-husbandry.ts:590-634`).
- Why: the walk writes `predation.guardianWalk*` only when the dog already has
  a `predation` seam (`:465-481`). Without `manage_predation action=register`
  on the dog herd, `guardianWalkReduction` returns 0 and `assignGuardian`
  always returns `GUARDIAN_WALK_STALE` (`predation.ts:327-329`). The
  yard-siting alert names repair/water and assignment but not the opt-in
  (`species-husbandry.ts:722-731`).
- Exact fix: have `walk_guardian_dogs` create the predation seam when absent
  (or have `assignGuardian` accept a fresh species-detail walk stamp), and add
  `manage_predation action=register` to the yard-siting alert's
  `enablingTool` chain.
- Regression, positive: a never-registered dog is walked, then assigned, and
  risk falls.
- Regression, negative: a stale walk still returns `GUARDIAN_WALK_STALE` and
  no predation state is mutated.

### F5 - Medium - Night missed-chore notices skip never-performed chores

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`
  (`:979-1003`).
- Why: `lastChoreOrdinal` returns undefined for a chore never done, and the
  loop `continue`s (`:983-984`). The most neglected herd - one that has never
  done a chore - generates no `SPECIES_CHORE_MISSED` notice, only a due alert.
- Exact fix: when `last === undefined`, treat the herd's registration day
  (or detail creation day) as the baseline and emit a missed notice once the
  interval has elapsed.
- Regression, positive: a herd registered and never tended gets a missed
  notice after one interval.
- Regression, negative: a herd that performs the chore on schedule gets no
  missed notice.

### F6 - Medium - structured due-chore projection truncates at 8

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#speciesChoreProjection`
  (`:768-792`), `src/farmbench/engine/observe-views.ts` (`:4129-4132`).
- Why: `MAX_SPECIES_CHORE_PROJECTION = 8` slices the list, while `due` reports
  the full count (`:768`, `:782`, `:4130`). With several herds the agent sees
  `due: 20` but only 8 specific chores, with no indication of which were
  dropped.
- Exact fix: include a `truncated` count and sort by severity/dueDay before
  slicing, or raise the cap and page the remainder.
- Regression, positive: with 12 due chores, the view reports 8 rows plus
  `truncated: 4` and the highest-severity rows survive.
- Regression, negative: with 3 due chores, all 3 appear and `truncated` is 0.

### F7 - Low - tool description drifts from the accepted chore set

- Evidence: source-verified.
- File/symbol: `src/farmbench/tools/registry/species-husbandry.ts`
  (`perform_species_chore` description `:47-48`).
- Why: the description omits `repair_yard` and `water_yard`, which
  `SPECIES_CHORES` accepts (`species-husbandry.ts:220-233`), and says
  `collect_eggs (counting only, no saleable lot)` while the engine creates a
  saleable `EGG-CHORE-*` inventory lot (`:415-444`).
- Exact fix: regenerate the description from `Object.keys(SPECIES_CHORES)`
  and correct the `collect_eggs` wording.
- Regression, positive: the description lists every accepted chore id and
  says `collect_eggs` books a graded egg lot.
- Regression, negative: an unknown chore id still returns `UNKNOWN_TASK`.
