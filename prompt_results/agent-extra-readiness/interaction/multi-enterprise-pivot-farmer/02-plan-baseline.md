# 02 — Plan baseline

**Question:** trace `recordFarmPlan`; does the first whole-farm plan persist as a real, queryable
baseline?

## Contract (lat.md)

- `lat.md/runner-scripts.md#Whole-farm planning and budgeting`: `recordFarmPlan` files one plan per
  crop year with caller-supplied revenue, expense, capital and acreage; rejects negative or
  non-safe-integer money (`VALIDATION_ERROR`); requires an existing plan for `amend: true`
  (`PRECONDITION_FAILED`); amendments carry monotonic `revision` and `supersedes`.
  Tools `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status` live in the `finance`
  domain.
- The plan is agent-authored and never changes scoring.

## Live caller chain

- Tool entry `record_farm_plan` (`src/farmbench/tools/registry/farm-plan.ts:39`) is registered via
  `farmPlanToolEntries` in `src/farmbench/tools/registry.ts:185`.
- The handler calls `recordFarmPlan(state, input, state.clock)`
  (`src/farmbench/engine/farm-plan.ts:94`), which writes
  `state.extendedSystems.farmPlan.plans` (an optional canonical extension seam).
- Read-side callers: `latestFarmPlan` (`farm-plan.ts:204`) in `buildObservation`
  (`observe.ts:5521`) and the status/variance tools; `farmPlanVariance` (`farm-plan.ts:172`) and
  `farmPlanAlerts` (`farm-plan.ts:227`) are both wired.

## What works (runtime-probed, seed `"1"`)

- `record_farm_plan {plannedRevenueCents: 30000000, plannedExpenseCents: 12000000,
  capitalIntentCents: 4000000, acreageByEnterprise: {crops:100, livestock:20}}`
  → `OK`, plan `FARMPLAN-0-1`, `filedDay: 1`, `yearIndex: 0`; budget
  `{plannedMarginCents: 18000000, totalCashNeedCents: 16000000, plannedAcreage: 120}`.
- `get_farm_plan_status` → `plans: [FARMPLAN-0-1]`, `current: FARMPLAN-0-1`, `alerts: 0`.
- `get_farm_plan_variance` → `OK` for `FARMPLAN-0-1` (real ledger-derived variance).
- `get_observation` now carries `farmPlan: FARMPLAN-0-1`.
- A second non-amend filing in the same year is refused with `PRECONDITION_FAILED`; negative money
  is refused with `VALIDATION_ERROR` (engine + dispatcher schema).
- The plan persists in state (state hash changes once a plan is filed) and is queryable by id.

## What is broken or missing for an AI agent

- **F4 (low): `record_farm_plan` accepts a fieldless all-zero plan.** The tool defines no
  `inputSchema` and its wrapper defaults every money field to `0` via `numberArg(...)`; calling
  `record_farm_plan {}` returns `OK` with `FARMPLAN-0-1` at `0/0/0`. A typo'd or incomplete call
  silently records a meaningless baseline instead of `VALIDATION_ERROR`.
- **F5 (low, multi-year): `MAX_FARM_PLANS = 12` is a lifetime cap with no pruning.** Amendments
  count toward the cap, so repeated re-baselining across years eventually returns
  `RECORD_CAP_EXCEEDED` and the agent cannot file a new year's plan.

## How to fix

- Give `record_farm_plan` a required-fields `inputSchema` (the three money integers) or have the
  handler reject when the three money keys are all absent (return `VALIDATION_ERROR`) instead of
  silently defaulting to zero.
- Prune superseded plans (or cap plans per year) in `recordFarmPlan` before enforcing
  `MAX_FARM_PLANS`, so a multi-year run is not blocked by old amendments.

## Evidence

- `source-verified`: `farm-plan.ts:94` (`recordFarmPlan`), `:82` (`farmPlanBudget`),
  `:172` (`farmPlanVariance`), `:204` (`latestFarmPlan`), `:227` (`farmPlanAlerts`);
  `tools/registry/farm-plan.ts:39,79,87,115`.
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts`,
  `/tmp/probe-pivot-availability.seed1.ts` (seed `"1"`).
- Unit test: `tests/unit/engine/farm-plan.test.ts` (4 pass, including
  "planning tools are reachable through the dispatcher").

