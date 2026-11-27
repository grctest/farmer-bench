# Stage 2 — Plan baseline

Persona step: file the first whole-farm plan and confirm it persists as a queryable baseline.

## Source-verified

`src/farmbench/engine/farm-plan.ts#recordFarmPlan` (94–157) validates non-negative safe-integer money, allows one plan per crop year unless `amend: true`, caps at `MAX_FARM_PLANS` (12), and appends a real `FarmPlan` to `extendedSystems.farmPlan.plans`. `farmPlanBudget` (82–91) is transparent caller-supplied arithmetic. `latestFarmPlan` (204–224) resolves `supersedes` chains and returns the highest revision not superseded. `farmPlanAlerts` (227–253) reports an unfiled year via the status tool.

Live caller chain: `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` order 97.1 (`record_farm_plan`) → `recordFarmPlan(state, …, state.clock)` at line 39 → dispatcher commits the returned state after validation (`tools.md#Dispatcher sessions`). Readers: `get_farm_plan_variance` (97.2) and `get_farm_plan_status` (97.3) call `farmPlanVariance`/`latestFarmPlan`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls `assertFarmPlanState` on validated ticks, and `facade.ts#createRun` invokes it on creation (185).

## Runtime probe (seed 1)

`record_farm_plan({plannedRevenueCents:10000000, plannedExpenseCents:6000000, capitalIntentCents:1000000, acreageByEnterprise:{crops:100}})` → `OK`, plan `FARMPLAN-0-1`, budget `plannedMarginCents:4000000, totalCashNeedCents:7000000, plannedAcreage:100`. State confirmed `extendedSystems.farmPlan.plans.length === 1`.

## What works / what is broken

- **Works**: the first plan is a real persisted record, queryable by id and via `latestFarmPlan`; no hidden yield/price inference.
- **Broken / missing**: none on the baseline path. The plan is advisory by design (`lat.md/runner-scripts.md#Whole-farm planning and budgeting`); the agent must remember that variance cannot change decisions.
- **Fix**: none required for this stage.
