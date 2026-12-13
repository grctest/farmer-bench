# Stage: `projectHerdStructure` is advisory only

Design intent: `lat.md/livestock-systems.md#Genetics and breeding` says
`projectHerdStructure` and `replacementRate` are projections with no live caller in the tick, and
`lat.md/design-decisions.md#Evidence over claims` says a documented helper is not an implemented
mechanic.

## Scenario

An agent asks for a multi-year herd structure projection with an extreme cull rate and
`replacementsPerFemale`, then tries to treat the final snapshot as the herd's head count.

## Source evidence (source-verified)

- `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` is a pure function: it
  validates `annualCullRate` in 0..1 and `years` as a non-negative safe integer, copies and sorts
  cohorts by `ageYears`, and returns an array of snapshots. It takes no `FarmState`, so it cannot
  mutate the farm.
- Caller search over `src/` and `tests/`: only `tests/unit/engine/livestock-depth-e.test.ts`.
  No tool, tick system, dispatcher route or season path calls it.
- The only genetics tool surface, `get_genetics`
  (`src/farmbench/tools/registry/advanced-systems.ts` line 2693 ->
  `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus`), does not call it;
  it returns herd structure fields read from state plus `selectMatings` recommendations.
- The `genetics`/`mating_plan` action (`registry-livestock-depth.ts` line 243) returns
  recommendations only.

## Observed state changes

None. The projection returns plain arrays; no ledger, inventory, herd or NAV write exists on any
path.

## Rejection codes

`RangeError` for an out-of-range cull rate or invalid `years` (thrown at the helper boundary, not
a tool code). No tool exposes the helper, so no agent-facing code.

## Helper-internal defect (source-verified)

After aging every cohort by one year, replacements are added to `cohorts[0]` - the cohort that is
now at least one year old - instead of opening a new age-0 cohort. A caller reading the snapshot
after year 1 sees no newborn cohort at all, and the youngest row mixes yearlings with this year's
replacements.

## Verdict

- Projection cannot mutate state or be credited as inventory: **PASS** (runtime **not re-probed**).
- Internal replacement-merge logic: **FINDING** F1 in `findings-and-fixes.md` (advisory severity).
