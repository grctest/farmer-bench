# Stage 7 - Re-baselining

Prompt stage 7: record a second same-year plan after the pivot; does it
supersede the first as the queryable baseline?

## What works

- `recordFarmPlan` with `amend: true` requires an existing same-year plan and
  refuses otherwise (`src/farmbench/engine/farm-plan.ts:109-118`), then stamps
  `revision = previous.revision + 1` and `supersedes = previous.id`
  (`138-144`). It appends rather than overwrites, preserving the original for
  audit (`146-156`).
- `latestFarmPlan` resolves the chain: it filters to the year, collects the
  superseded ids, keeps unsuperseded plans and returns the highest revision
  (`farm-plan.ts:204-224`).
- Queryability after the pivot: `get_farm_plan_status` reports all plans plus
  `current = latestFarmPlan` (`tools/registry/farm-plan.ts:103-120`);
  `get_farm_plan_variance` defaults to the latest plan but accepts an explicit
  `planId` for the superseded one (`64-98`); observation projects
  `latestFarmPlan` (`engine/observe.ts:3344`, `3674`); an amendment alert is
  raised (`farm-plan.ts:244-252` via `observe-alerts.ts:2795`).
- The pivot itself does not interfere: the plan is stored under
  `extendedSystems.farmPlan` and the pivot writes other seams. The plan's
  acreage map is caller-supplied, so the agent can record post-pivot enterprise
  acreage.

## What is broken or missing

1. **MP-05 - a same-year re-plan without `amend` is refused with a bare code.**
   The tool returns `{ state, code: 'PRECONDITION_FAILED', data: {} }`
   (`tools/registry/farm-plan.ts:57`); the agent is not told to retry with
   `amend: true`.
2. **MP-06 - variance re-derives absolute-day arithmetic.** `farmPlanVariance`
   uses a local `absoluteDay = year * 365 + day` (`farm-plan.ts:180-182`)
   instead of `absoluteRunDay` (`src/farmbench/core/calendar.ts:94-102`), the
   documented single authority (`lat.md/simulation.md:47`). The window values
   agree today, but two formulas for one coordinate is a drift risk.
3. **Note - the plan cap is run-lifetime.** `MAX_FARM_PLANS` = 12 across the
   whole run (`farm-plan.ts:41`, `119-121`), with no pruning of superseded
   plans. Two plans for the pivot are fine, but a long-horizon agent that
   re-baselines monthly exhausts the cap and can then never re-baseline again.
   Consider pruning superseded plans (keeping the latest per year) or raising
   the bound for the season harness.

## Fix

- Return `data: { reason, amend: true, enablingTool: 'record_farm_plan' }` on
  the already-filed refusal, and a distinct reason for "amend without a plan".
- Use `absoluteRunDay` in `farmPlanVariance`.
- Decide whether the cap is per run or per year and prune superseded plans if
  per year.
