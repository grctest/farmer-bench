# Stage 2 - Plan baseline

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` validates money as
  non-negative safe integers (farm-plan.ts:99-108), enforces one plan per crop
  year unless amending (farm-plan.ts:109-118), caps the series at
  `MAX_FARM_PLANS` (farm-plan.ts:119-121), assigns `FARMPLAN-<year>-<n>` and
  persists into `extendedSystems.farmPlan.plans` (farm-plan.ts:129-156).
- `latestFarmPlan` returns the highest-revision plan for the current year
  (farm-plan.ts:204-219), and `get_farm_plan_variance` resolves it by id or
  latest (farm-plan.ts:71-97).
- The tool returns the plan plus its budget (farm-plan.ts:51-56).

## What is broken or missing

- The plan is not linked to any enterprise activation: it stores
  `acreageByEnterprise` as free-form keys (farm-plan.ts:122-128) with no check
  against `activeDomains` or catalog enterprise ids, so it can claim an
  enterprise that does not exist on the farm.
- `id` uses total plan count (`plans.length + 1`), so after capped retention the
  sequence can differ from the per-year revision; ids stay unique because the
  array only grows, but the id is not a stable per-year sequence.

## Fix

- Validate `acreageByEnterprise` keys against the catalog's enterprise/domain vocabulary (advisory warning, not a refusal), and allocate ids from a persisted high-water mark.
