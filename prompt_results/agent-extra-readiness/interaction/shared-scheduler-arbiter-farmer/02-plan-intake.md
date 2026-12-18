# Stage 2 — Plan intake

**Question:** does a whole-farm plan convert enterprise intentions into real
queued orders with a priority and an enterprise identity?

## What the docs say

`lat.md/runner-scripts.md#Whole-farm planning and budgeting` (lines 75–81):
a whole-farm plan is "an optional agent-authored record with a caller-supplied
budget and a variance report derived from the real ledger." Tools are
`record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status`. It "never
reveals hidden yields or prices and never changes scoring." It does **not**
claim to mint work orders.

## What the code does

- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (lines 94–157) validates
  money and acreage, builds a `FarmPlan` (`id`, `yearIndex`,
  `acreageByEnterprise`, `revision`/`supersedes`, `note`) and writes only
  `extendedSystems.farmPlan.plans`. It returns `{ plan, budget }` from
  `farmPlanBudget` (lines 82–91) — no `workOrders` mutation, no queue entry.
- `FarmPlanInput.acreageByEnterprise` (`farm-plan.ts:55`) is a
  `Record<string, number>` of intended acres only; it carries no priority and
  no work-order operation.
- `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` registers the
  three finance-domain tools; none creates a work order.

The actual order-intake path is the field-work tools:
`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
(lines 822–1286) → `createWorkOrder`. Live chain:
`plant_field`/`till_field`/... → `createOperationWorkOrder` →
`createWorkOrder` (`work-orders.ts:585`) → `maybeActivateCropWorkOrder`
(which either binds and activates, or leaves a `queued`/`proposed` order with
`activate_work_order` as the enabling tool).

Two properties of that path matter for this lens:

- **Priority:** `createOperationWorkOrder`'s `createWorkOrder({...})` call
  (1262–1286) does not pass `priority`, so `createWorkOrder` sets
  `priority: input.priority ?? 0` (`work-orders.ts:645`). Every order created
  through the public field-work surface starts at priority 0. The only public
  setter is `src/farmbench/tools/registry/scheduler.ts#reorder_work_order`
  (lines 548–616), which calls
  `src/farmbench/engine/scheduler/carry-over.ts#reorderWorkOrder` (482–491).
- **Enterprise identity:** also not passed by the tool path, so
  `enterpriseId` defaults to `fieldId` (`work-orders.ts:623`).

## What works

- A plan files once per crop year, validates caller money, caps at
  `MAX_FARM_PLANS`, and supports monotonic amendments (`farm-plan.ts:119–144`).
- `farmPlanVariance` compares the filed plan with `buildFinancialReport` and
  `buildBalanceSheetReport` (`farm-plan.ts:172+`), giving the agent a real
  plan-vs-actual report after the season.

## What is broken / missing

The stage's premise — "plan intake converts enterprise intentions into real
queued orders" — is **false** in the current build. The agent that files a
plan has scheduled nothing; it must separately issue each field-work tool
call. There is no plan→proposal bridge, no plan-derived priority, and no
plan-derived enterprise tag. This is unchanged from the prior audit's F2.

## Fix

1. Either correct `lat.md/runner-scripts.md#Whole-farm planning and budgeting`
   to state explicitly that a plan is advisory and never populates the queue
   (cheapest, honest fix), or
2. add an explicit `plan_to_work_orders` tool that reads
   `state.extendedSystems.farmPlan` and emits `proposed` orders per
   `acreageByEnterprise` key, with a published priority rule and an
   `enterpriseId` equal to the plan's acreage key, still requiring agent
   activation. Do not make plan filing auto-dispatch work — that would break
   the "agent-authored record, not a rule" contract.
