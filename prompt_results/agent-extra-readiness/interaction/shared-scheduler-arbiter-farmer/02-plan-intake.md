# Stage 2 — Plan intake

## Question

Does a whole-farm plan convert enterprise intentions into real queued orders with a priority and an enterprise identity?

## Intended contract (docs)

`lat.md/runner-scripts.md#Whole-farm planning and budgeting`: "A whole-farm plan is an optional agent-authored record with a caller-supplied budget and a variance report derived from the real ledger." The prompt's persona "builds a whole-farm plan, queues work orders for several enterprises." `lat.md/state-model.md#Active domains` frames the multi-enterprise context. The audit treats a plan that never reaches the queue as a finding, not a pass.

## What works

- `record_farm_plan` is registered and settles real state: `probe-live.ts` returned `ok:true/code:OK` and stored one plan under `extendedSystems.farmPlan.plans`.
- The plan preserves the caller's enterprise acreage map verbatim: probe `acreageByEnterprise = {corn:40, soy:30, wheat:20}`, and `farmPlanBudget` computes `plannedAcreage: 90` from those values (`src/farmbench/engine/farm-plan.ts#farmPlanBudget:82-91`).
- `recordFarmPlan` validates inputs and supports re-baselining via `amend:true` (farm-plan.ts:94-157), so the accounting side is functional.

## What is broken or missing for an AI agent

- **The plan creates zero work orders.** `probe-live.ts`: `workOrdersBefore: 0`, `workOrdersAfter: 0`, `planCreatedAnyWorkOrder: false`. Live-caller trace: `src/farmbench/tools/registry/farm-plan.ts#record_farm_plan` → `farm-plan.ts#recordFarmPlan:94-157` → writes only `extendedSystems.farmPlan.plans`; no `createWorkOrder` call exists anywhere in `farm-plan.ts`, and grep confirms no tool or engine module compiles `acreageByEnterprise` into orders.
- **There is no enterprise key shared between the plan and the queue.** Plan enterprises are arbitrary strings (`corn`, `soy`, `wheat`); work-order `enterpriseId` defaults to the field id (`F-001`) and is not settable (stage 1). So even the *identity vocabulary* is disconnected: an agent cannot express "this queued order belongs to the `corn` enterprise in my plan."
- **No priority or due date flows from the plan.** Even if an agent files a plan with per-enterprise capital/acreage intent, there is no tool that turns that intent into a prioritized queue entry; `reorder_work_order` is the only priority setter and it operates on an existing order id.

This is the central intent-vs-reality gap for this lens: the "one shared queue fed by a whole-farm plan" described in the prompt does not exist. Work orders enter the queue one at a time through field-work tools, never as a plan artifact.

## Fix

1. Add `queue_farm_plan` (or extend `record_farm_plan` with `queue: true`) that, for each `acreageByEnterprise` key, calls `createWorkOrder` with `enterpriseId = key`, a caller-supplied `priority`, and `dueDay`, splitting the acreage across eligible fields — or publish a dedicated `plan-to-orders` tool that an agent must explicitly invoke.
2. If the plan is intentionally accounting-only, rename the documented guarantee and add an explicit `queue_work_order_for_enterprise` tool so enterprise-tagged, prioritized orders can be created without buying new land per enterprise.
3. Add a regression probe asserting that filing a plan with N enterprises yields N queued orders with matching `enterpriseId` values.

## Evidence citations

`src/farmbench/engine/farm-plan.ts#recordFarmPlan:94-157,137,152`, `#farmPlanBudget:82-91`; `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries:22-43`; `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder:384`; probe `probe-live.ts` field `planIntake` (all keys).
