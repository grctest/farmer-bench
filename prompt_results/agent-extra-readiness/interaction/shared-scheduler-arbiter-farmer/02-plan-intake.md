# Stage 2 - Plan intake: does a whole-farm plan become queued orders?

## Design intent

The prompt asks whether a whole-farm plan converts enterprise intentions into
real queued orders with a priority and an enterprise identity.
`lat.md/runner-scripts.md#Whole-farm planning and budgeting` describes the plan
as "an optional agent-authored record with a caller-supplied budget and a
variance report derived from the real ledger".

## What the code does

- `record_farm_plan` (`src/farmbench/tools/registry/farm-plan.ts:17-68`) calls
  `recordFarmPlan` (`src/farmbench/engine/farm-plan.ts`) with revenue, expense,
  capital and `acreageByEnterprise`; it returns `{ plan, budget }`.
- No code reads a plan to create work orders: `recordFarmPlan` writes
  `state.farmPlans` only, and grep finds no `workOrders` write in
  `src/farmbench/engine/farm-plan.ts`.
- Work orders are created only by explicit operations: the work-order tools
  (`src/farmbench/tools/registry-work-orders.ts:1098`), scheduler verification /
  replant orders (`src/farmbench/tools/registry/scheduler.ts:829`, `:967`),
  engine-generated pond harvest (`src/farmbench/engine/animal-enterprises.ts:781`)
  and automation irrigation (`src/farmbench/engine/automation.ts:642`), plus
  agronomy weather events (`src/farmbench/engine/agronomy-field-weather.ts:237`).
  None of these reads a farm plan, and none sets `priority` or `enterpriseId`
  (see stage 3).

## What works

The plan is honest about being advisory: the docs say it "never changes
scoring", and variance is computed from the real ledger
(`farmPlanBudget`, `farmPlanVariance`). As a budgeting aid it is functional.

## What is broken or missing

Plan intake into the shared queue does not exist (finding F4, medium). The
`acreageByEnterprise` record is stored but never joined to orders, so an agent
cannot express "enterprise X gets priority Y" through the plan; it must create and
reorder every order by hand. Under this prompt's lens that is a missing bridge,
even though it matches the documented advisory scope.

## How to fix

Either keep the plan advisory and state explicitly in
`lat.md/runner-scripts.md#Whole-farm planning and budgeting` that no order is
generated from it, or add an opt-in `materialize_plan` step that creates proposed
(not queued) work orders per enterprise with the plan's priority, leaving
activation to the agent. The second is a design change, not an audit fix; the
minimum is the documentation sentence.

## Runtime status

Not re-probed.
