# 02 — Plan intake

## Scope

Does a whole-farm plan convert enterprise intentions into real queued orders with a priority and an enterprise identity?

## Contract

`lat.md/runner-scripts.md#Whole-farm planning and budgeting` describes a plan as "an optional agent-authored record with a caller-supplied budget and a variance report derived from the real ledger" that "never changes scoring". It publishes `record_farm_plan`, `get_farm_plan_variance` and `get_farm_plan_status` in the finance domain.

## Source trace

- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (line 94) validates and appends a `FarmPlan` to `state.extendedSystems.farmPlan.plans`, carrying `plannedRevenueCents`, `plannedExpenseCents`, `capitalIntentCents` and `acreageByEnterprise` (a free-form `Record<string, number>`), plus `farmPlanBudget` (line 82).
- Tools: `src/farmbench/tools/registry/farm-plan.ts` (`farmPlanToolEntries`), registered in the finance domain (`src/farmbench/tools/registry.ts:185`).
- Consumers of `farmPlan`: `src/farmbench/tools/registry/finance-credit.ts:345` and `src/farmbench/tools/registry/finance.ts:1364` read a `farmPlanFiled` flag. There is **no** reference to `farmPlan` in `src/farmbench/engine/scheduler/**`; `recordFarmPlan` never calls `createWorkOrder` or `queueWorkOrder`.

## Evidence (`probe-verified`, seed 1)

```
record_farm_plan: OK workOrders: 0
plan status code: OK hasPlans: 1
observation workOrders: 0
```

So filing a plan with `acreageByEnterprise: { crop: 40, livestock: 10 }` produces no work orders, no priority and no enterprise identity in the queue.

## What works

- The plan is stored, amended, and its budget/variance are derived from the real ledger (`farmPlanBudget`, `farmPlanVariance`, `farmPlanAlerts`).
- `acreageByEnterprise` accepts the enterprise keys an agent would use.

## What is broken or missing

- **Plan intake does not feed the shared queue.** There is no path from `acreageByEnterprise` to per-enterprise `WorkOrderState`s. An agent that writes a whole-farm plan must still hand-create each order via `plant_field`/`spray_field`/`manage_herd_work`/`start_work_order`, which is where priority and enterprise identity would have to come from — and `start_work_order` cannot stamp either field.
- The plan is not linked to any work order (`WorkOrderState` has no plan id), so plan-vs-actual cannot be reconciled by enterprise through the scheduler.

## Fix

- If plan-driven sequencing is intended, add a `materialize_farm_plan` (or a `planId` argument on the field/enterprise tools) that emits proposed/queued orders for each `acreageByEnterprise` entry, stamping `enterpriseId` and a default `priority` per enterprise, and records a `planId` link on the order.
- If the plan is intentionally financial-only, keep the current behaviour but state it in the tool description and `lat.md/runner-scripts.md#Whole-farm planning and budgeting` so an agent does not expect the queue to be seeded by `record_farm_plan`.

Evidence class: `source-verified` + `probe-verified (seed 1)`.
