# Stage 7 - Re-baselining

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- A second same-year plan succeeds only with `amend: true`
  (farm-plan.ts:112-118); it gets `revision = previous + 1` and
  `supersedes: previous.id` (farm-plan.ts:138-143).
- `latestFarmPlan` picks the highest revision for the year (farm-plan.ts:204-219),
  and both `get_farm_plan_status` and `get_farm_plan_variance` read it
  (farm-plan.ts:71-97, 100-120), so the amendment is the queryable baseline.
- The tool description explicitly advertises amend (farm-plan.ts:26-27).

## What is broken or missing

- Re-baselining is not automatic after a pivot: without `amend: true` the call
  returns `PRECONDITION_FAILED` (farm-plan.ts:116-118) and the tool result data
  is `{}` (farm-plan.ts:57), so the agent gets no new plan and no hint that amend
  is the fix - the code alone must be read from the description.
- The amendment is not linked to what changed (no pivot ids/domain snapshot), so
  variance compares against a plan that may predate a structural change with no
  record of why it was revised.
- `MAX_FARM_PLANS` bounds the series globally; after twelve plans (across years)
  an amendment is `RECORD_CAP_EXCEEDED` (farm-plan.ts:119-121) even within one
  year, because old-year plans are never pruned.

## Fix

- On `PRECONDITION_FAILED` return `{ enablingTool: 'record_farm_plan',
  reason: 'pass amend:true to re-baseline the current year' }`; attach the
  active-domain snapshot to an amendment; prune or compact prior-year plans
  before enforcing the cap.
