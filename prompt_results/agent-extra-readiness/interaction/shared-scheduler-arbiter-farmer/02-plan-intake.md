# Stage 2 - Plan intake

**Verdict:** BROKEN (for this stage's premise)
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` persists a validated
  plan with revenue/expense/capital assumptions and per-enterprise acreage
  (farm-plan.ts:94-157), and `latestFarmPlan` resolves the newest revision
  (farm-plan.ts:204-219).
- The tool surface is `record_farm_plan` / `get_farm_plan_variance` /
  `get_farm_plan_status` in `src/farmbench/tools/registry/farm-plan.ts`
  (orders 97.1-97.3), and the observation exposes `farmPlan`
  (observe.ts:4372).

## What is broken or missing

- A whole-farm plan converts **no** enterprise intention into a queued work
  order. `recordFarmPlan` writes only `extendedSystems.farmPlan`; it does not
  touch `state.workOrders`, the scheduler, or any machine/operator binding.
  The prompt's premise that a plan feeds many enterprises into one queue is not
  what the code does: the plan is a budgeting and variance record.
- Consequently, "enterprise identity" on an order comes from the creating tool
  (`CreateWorkOrderInput.enterpriseId`, work-orders.ts:623), never from the plan.

## Fix

- Either document that the plan is advisory (and drop the "feeds the queue"
  claim from `lat.md/runner-scripts.md#Whole-farm planning and budgeting`), or
  add an explicit planning tool that turns plan lines into proposed work orders
  the agent must still activate. Do not silently auto-queue.
