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
- Re-verified: `species-husbandry.ts:265-272` (mapping), `:288-289` (null
  gate), `:290-291` (mortality-only exemption from the species match);
  `registry/species-husbandry.ts:48` (description). `speciesChoreAlerts` also
  skips herds whose detail kind is null (`species-husbandry.ts:688-690`), so
  those species never see a mortality due alert either (source-verified).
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
- Re-verified: qualification gate `registry/species-husbandry.ts:55-67`;
  description `:47-48` names no operator or qualification. The generated
  closed schema is built from fallback keys (`schema-extras.ts:20-46`), so even
  where `operator_id` is admitted as a key it carries no qualification
  semantics or enabling-tool hint (source-verified).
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
- Re-verified: `species-husbandry.ts:538-554`. The documented design is
  "routine livestock chores use a direct phase allowance" (`lat.md/scheduler.md:3`),
  but the allowance seam `src/farmbench/engine/herd-work.ts#recordDirectHerdChore`
  (`herd-work.ts:126-190`, cap `HERD_CHORE_PHASE_CAP = 8` at `:50`) is called only
  from `registry-livestock.ts:348` and the herd-work registry paths
  (`registry/scheduler.ts:371,425,515`); no species-chore path calls it
  (source-verified).
- Exact fix: route the chore cost through the scheduler/work-order capacity
  check used by other labour actions, or document the direct-charge exception
  in the tool description and cap chores per phase.
- Improved fix: because species chores are not field work orders, the correct
  owner is the existing direct-chore allowance, not the scheduler: call
  `recordDirectHerdChore` for each species chore so the first
  `HERD_CHORE_PHASE_CAP` in a phase are included and later ones post
  `herdChoreOvertimeCostCents()`. Keep the chore's own `labor`/`cash` entry as
  the base charge and let the allowance add only the overtime entry, so the
  cost is not double-posted; return `choreCapacityBound` like the livestock
  registry does. `recordDirectHerdChore` is shared with `manage_livestock`
  (`registry-livestock.ts:348`) and the herd-work registry paths
  (`registry/scheduler.ts:371,425,515`), so its ledger/notice behaviour for
  those callers must stay unchanged. Regression scenarios: with nine chores in
  one phase, the ninth posts overtime once and reports
  `choreCapacityBound: true`; with three chores, no overtime posts and the base
  ledger entry is unchanged; a `manage_livestock` chore still posts its
  existing allowance/overtime exactly once.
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
- Re-verified: `species-husbandry.ts:453-481`, `:590-634`;
  `predation.ts:315-317` (`assignGuardian` also requires the protected herd to
  have a predation seam), `:327-329`. The yard-siting alert
  (`species-husbandry.ts:722-731`) still names only `repair_yard`/`water_yard`
  and `assign_guardian` (source-verified).
- Exact fix: have `walk_guardian_dogs` create the predation seam when absent
  (or have `assignGuardian` accept a fresh species-detail walk stamp), and add
  `manage_predation action=register` to the yard-siting alert's
  `enablingTool` chain.
- Improved fix: the alert chain must start with `manage_predation
  action=register` for the dog herd, and the assignment step also needs a
  registered protected herd (`predation.ts:315-317`), so the message should
  distinguish "register the dog" from "register the protected herd" before
  `assign_guardian`. Regression scenarios: a never-registered dog gets a
  yard-siting alert that names register first; after registering both herds,
  walking and assigning succeed and `predationRisk` falls; a stale walk still
  returns `GUARDIAN_WALK_STALE`.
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
- Re-verified: `species-husbandry.ts:979-1003`; `lastChoreOrdinal` `:121-173`
  returns undefined on a missing stamp (source-verified).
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
- Re-verified: `species-husbandry.ts:768`, `:780-782`;
  `observe-views.ts:4130-4131`; `registry/species-husbandry.ts:101`. Also note
  that `due` counts every `speciesChoreAlerts` row (pen-cleaning, neglect and
  yard-siting included at `species-husbandry.ts:677-731`), while the projection
  keeps only rows with a `choreId` (`:780-781`), so the two numbers can
  disagree even without truncation (source-verified). The mismatch is therefore
  wider than the original finding states.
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
- Re-verified: `registry/species-husbandry.ts:47-48`;
  `species-husbandry.ts:220-233` (`repair_yard`/`water_yard`), `:415-444`
  (`EGG-CHORE-*` lot with grade and value) (source-verified).
- Exact fix: regenerate the description from `Object.keys(SPECIES_CHORES)`
  and correct the `collect_eggs` wording.
- Regression, positive: the description lists every accepted chore id and
  says `collect_eggs` books a graded egg lot.
- Regression, negative: an unknown chore id still returns `UNKNOWN_TASK`.

## New findings (enhancement pass)

### NEW-01 - Medium - `mortality_pickup` never collects or disposes of anything

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`
  (`:234-240`), `#performSpeciesChore` (`:275-580`).
- Why: `mortality_pickup` is advertised as "Collect and dispose of
  mortalities", but there is no mortality branch in `performSpeciesChore`
  (the branches are brooder, litter, eggs, hoof, parasite, walk, repair, water,
  `:329-518`). It falls through to the generic path: a `speciesDetail` stamp, a
  zero health delta (`:240`, `:536`) and a 1,200c `labor`/`cash` charge
  (`:538-554`). It does not remove dead head, record a disposal movement, or
  clear the carcass attractant that `predationRisk` reads
  (`predation.ts:419-421`). The chore is a priced no-op.
- Exact fix: wire `mortality_pickup` into the existing dead-stock disposal and
  carcass seams (consume the herd's uncollected carcasses/death-movement
  backlog, record the disposal method, feed the disposal-compounding clock),
  or remove it from `SPECIES_CHORES` until it has a real effect. Coordination:
  apply together with F1 - widening the species gate first would only widen a
  no-op, and removing the chore would make F1 moot, so the preferred order is
  effect first, then the gate.
- Regression, positive: a herd with uncollected carcasses performs the chore
  and `uncollectedCarcassCount` falls by the collected count, a disposal
  record is written and the 1,200c ledger entry posts once.
- Regression, negative: a herd with no mortalities returns a specific
  `PRECONDITION_FAILED` with no ledger post and no stamp change.

### NEW-02 - Low - mortality once-per-day guard is keyed on the last chore

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  (`:296-311`), `#SPECIES_CHORES` (`:234-240`), `#speciesChoreAlerts`
  (`:733-761`).
- Why: the per-day mortality guard reads `detail.lastChoreId ===
  'mortality_pickup'` (`:304-311`). Any other chore on the same herd
  overwrites `lastChoreId` (`:527-530`), so an interleaved chore re-enables a
  second `mortality_pickup` in the same day (both the same-tick guard at
  `:296-303` and the daily guard then pass). Separately, the published
  `intervalDays: 7` (`:238`) drives due/missed alerts (`:737-761`) while the
  tool description and guard allow once per day.
- Exact fix: keep a dedicated `lastMortalityPickupYearIndex/Day` stamp (like
  the `collect_eggs` fields) and either align `intervalDays` with the daily
  semantics or enforce the 7-day interval in the chore.
- Regression, positive: two `mortality_pickup` calls with an interleaved
  `check_brooder` on the same herd are still rejected the second time.
- Regression, negative: one `mortality_pickup` per day still succeeds and
  posts once.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F1 | Confirmed - species gate still precedes the mortality exemption |
| F2 | Confirmed - operator qualification still undocumented |
| F3 | Confirmed - no direct-chore allowance on the species path |
| F4 | Confirmed - predation opt-in still a hidden prerequisite |
| F5 | Confirmed - never-performed chores still skipped at Night |
| F6 | Confirmed - projection still capped at 8; `due` counts non-chore rows too |
| F7 | Confirmed - description still omits `repair_yard`/`water_yard` |
| NEW-01 | New - `mortality_pickup` has no mortality effect |
| NEW-02 | New - mortality daily guard keyed on `lastChoreId` |

Counts: 7 confirmed / 0 corrected / 0 invalidated / 2 new. Runtime behaviour
not re-probed; all dispositions are source-verified.
