# Stage 1 — Orientation

**Question:** does the agent see each order's current status and available operations before acting?

## What works (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` (observe.ts:4013) assembles one `Observation` per round; its `WorkOrderObservation` type (observe.ts:1949–2002) publishes `id`, `operation`, `fieldId`, `status`, `progressPct`, `pausedReason`, `priority`, `dueDay`, `machineId`, `operatorId`, `acres`, `domain`, `enterpriseId`, `resumeConditions`, `stale`, `createdTick`, `startedTick`, `committedZones`, plus fairness, coverage and gate views. The gate view (`observe-views.ts#workOrderGateView`, :2084) adds `operatorQualified`, `operatorFatigue`, `daylightLegal`, automation and machine-service readouts.
- The read tool `get_work_orders` (`src/farmbench/tools/registry/observe.ts:450`) returns **all** `state.workOrders`, including terminal ones, with cursor/limit paging. So an agent can confirm a transition to `complete`/`cancelled`/`failed` after acting.
- `get_work_order_resume` (`src/farmbench/tools/registry/scheduler.ts:1176`) answers "can this paused order resume?" from real state via `autoResumeDecision`, with `allowed`, `action`, `decisionCode`, `reason`, `sunkCostCents` and `autoCancelPausedDays`.
- `lat.md/tools.md:33` documents this split: terminal orders are filtered from the headline observation, and proposed orders surface as `work_order` alerts naming `activate_work_order`.

## What is broken / missing for an agent

1. **No legal-transition readout.** There is no `availableOperations`, `allowedTransitions`, `nextStatuses` or equivalent field anywhere under `src/farmbench` (grep: no matches). The agent sees `status` and `operation` but must infer which verb is legal next from tool descriptions or the `ALLOWED` table in source — which is not published in `lat.md/scheduler.md#Work orders`.
2. **Terminal orders are invisible in the main observation.** `observe-views.ts:4820–4821` filters with `!TERMINAL_WORK_ORDER_STATUSES.has(order.status)`. An agent that never calls `get_work_orders` cannot tell a completed order from a deleted one; completion evidence is only in the tool result or a separate read.
3. **Argument vocabulary mismatch at activation (see F1).** `activate_work_order` has no hand-written `inputSchema`; its generated provider schema (`input-schema-fallbacks.json`, tool `activate_work_order`) omits `workOrderId`, while `get_work_order_resume`'s own description tells the agent to "Pass workOrderId". An agent following that guidance can trigger `UNKNOWN_ID` at the activation core.

## How to fix

- Add a `legalTransitions` (or `availableOperations`) field to `WorkOrderObservation`, derived from `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (export a read-only accessor) so the agent sees the permitted next statuses per order.
- Either stop filtering terminal orders from the headline observation or add a bounded `recentlyCompleted` slice with ids and settling tick; keep `get_work_orders` as the full history.
- Register `workOrderId` in `COMMON_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` and read it in `activateOperationWorkOrder` (fixed in F1).

**Evidence:** source-verified (observe.ts:1949/4013, observe-views.ts:2084/4820, registry/observe.ts:450, registry/scheduler.ts:1176); committed-artifact (`input-schema-fallbacks.json`); no runtime probe.
