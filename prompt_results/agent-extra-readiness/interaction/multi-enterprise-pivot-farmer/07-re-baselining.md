# 07 — Re-baselining

**Question:** record a second same-year plan after the pivot; does it supersede the first as the
queryable baseline?

## Contract (lat.md)

- `lat.md/runner-scripts.md#Whole-farm planning and budgeting`: amendments require an existing
  plan (`PRECONDITION_FAILED` otherwise), carry a monotonic `revision` and a `supersedes` id, and
  `latestFarmPlan` resolves superseded amendments before queries and alerts fire.
- `farmPlanVariance` compares a plan with the year's realised ledger figures.

## Live caller chain

- `record_farm_plan` tool handler (`tools/registry/farm-plan.ts:39`) → `recordFarmPlan`
  (`engine/farm-plan.ts:94`) → appends a new `FarmPlan` with `revision`/`supersedes`.
- `get_farm_plan_status` (`tools/registry/farm-plan.ts:115`) → `latestFarmPlan`
  (`engine/farm-plan.ts:204`) and `farmPlanAlerts` (`:227`).
- `get_farm_plan_variance` (`tools/registry/farm-plan.ts:79`) → `latestFarmPlan` plus
  `farmPlanVariance` (`:172`).
- `buildObservation` exposes `farmPlan: latestFarmPlan(state)` (`observe.ts:5521`).

## What works (runtime-probed, seed `"1"`)

- After the pivot, `record_farm_plan {..., amend: true}` → `OK` plan `FARMPLAN-0-2`,
  `revision: 1`, `supersedes: "FARMPLAN-0-1"`, `filedDay: 1`, `yearIndex: 0`.
- `get_farm_plan_status` returns both plans and sets `current: FARMPLAN-0-2`;
  `alerts: 1` (the low `farmplan:amended` note).
- `get_farm_plan_variance {}` defaults to `FARMPLAN-0-2`; passing `{planId: "FARMPLAN-0-1"}` still
  retrieves the original plan with its own realised variance.
- `get_observation().farmPlan` switches from `FARMPLAN-0-1` to `FARMPLAN-0-2`, and `stateHash`
  changes (`cf912c57…` → `2e907dab…`) because the plan record is part of canonical state.
- `amend: true` with no prior plan for the year returns `PRECONDITION_FAILED` (engine).

## What is broken or missing for an AI agent

- **F5 (low, multi-year):** amendments count toward the lifetime `MAX_FARM_PLANS = 12` cap; a
  long run that re-baselines every year can eventually hit `RECORD_CAP_EXCEEDED` and lose the
  ability to file a new year's plan.
- **Minor:** the amended plan's `filedYearIndex`/`yearIndex` are correct, but an amendment in a
  new `yearIndex` cannot supersede the previous year's plan (by design — `current` filters by
  year). This is expected; no action needed.

## How to fix

- Prune already-superseded plans (keep the newest plan per year) before enforcing
  `MAX_FARM_PLANS` in `recordFarmPlan`, so re-baselining stays available over a multi-year run.

## Evidence

- `source-verified`: `engine/farm-plan.ts:94,172,204,227`; `tools/registry/farm-plan.ts:39,79,115`;
  `observe.ts:5521`.
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts`,
  `/tmp/probe-pivot-rebaseline.seed1.ts` (seed `"1"`), outputs in
  [verification.md](verification.md).
- Unit test: `tests/unit/engine/farm-plan.test.ts` ("a second plan for the same year is refused and
  budget has no hidden data" — pass).

