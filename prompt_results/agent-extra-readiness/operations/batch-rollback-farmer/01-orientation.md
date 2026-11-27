# Stage 1 — Orientation

## Question

Does the agent see the session's mutable state before submitting a batch?

## Intended contract (docs)

`lat.md/tools.md#Observations:21-24` says `buildObservation` projects fields, herds, work orders, alerts, notices, deadlines, and the previous-day result into one view, with `readiness` and `pendingInputs` for delegation and undelivered orders. `lat.md/tools.md#Dispatcher sessions:15-17` describes sessions carrying mutable run context across rounds with idempotent, budgeted invocation, and `invokeBatch` running multi-call rounds transactionally. `lat.md/tool-catalog.md#Observation and memory:9-11` names `get_observation`, `get_grid_status`, and observability reads.

## What works

- The `--seed 1` persona season is reachable entirely through public tools: `createRun({seed:'1'}) → createSession → invokeTool` with `end_phase`/`end_day` reaches 1460 ticks, 0 failures, hash `8a648f99…`, `navCents: 19359296` (`probe-09-season.ts`). The `end_day` branch in reflection is required; a loop using only `end_phase` stalls at tick 974 with 729 rejections.
- `get_observation` is live and rich: 36 keys including `workOrderIds`, `workOrderCount`, `workOrders`, `cashFlow`, `pendingInputs`, `readiness`, `fields`, `deadlines`, and `alerts` (orientation probe). `get_work_orders` (`src/farmbench/tools/registry/observe.ts:368`) exposes the full order record including `resumeConditions`, `pausedDay`, `machineId`, and `operatorId` (grid probe).
- `get_grid_status` is live for realism sessions and returns geometry, a checksum, moisture means, paged cells, and dirty zones (observability probe; `tools/registry/observability.ts#getGridStatus:458-546`).
- The batch surface itself is a dispatcher API, not a registered agent tool: `src/farmbench/public/ops-runner.ts:56-63` exports `invokeBatch`, and `providers/session.ts:821`, `runner/play.ts:97`, and `season/human-baseline.ts:223` call it. `availableTools` therefore does not list `invokeBatch`, which matches the provider protocol (tool calls are *submitted* as a batch).

## What is broken or missing for an AI agent

- The compact observation hides the very carry-over fields this audit targets: its `workOrders` view has 13 keys (`id`, `operation`, `fieldId`, `status`, `progressPct`, `pausedReason`, `priority`, `dueDay`, `machineId`, `operatorId`, `acres`, `domain`, `enterpriseId`) and no `resumeConditions`, `pausedDay`, `overdueBumps`, or `stale` (orientation probe). The agent must spend an extra tool call on `get_work_orders` to see them.
- `get_grid_status` never exposes a `GridTickSnapshot`: no chunks, dirty-bit snapshot, thermal arrays, or rollback digest — only an 8-hex `checksum` and aggregate moisture. A checksum that stayed `72709aeb` before, during, and after a failed batch while the batch envelope claimed day 3 (grid probe) shows it is a weak confirmation signal.
- There is no read that reports "this batch was rolled back" or the pre/post state hash pair; the agent cannot orient on rollback outcome from observation alone.

## Fix

1. Add `resumeConditions`, `pausedDay`, `overdueBumps`, and `lastProgressTick` to `WorkOrderObservation` and the projection in `src/farmbench/engine/observe.ts#buildObservation` so the compact view agrees with `get_work_orders`.
2. Add a bounded `gridRollback` view (checksum, dirty-chunk digest, thermal digest) to `buildObservation` or a `get_grid_snapshot` tool in `observabilityToolEntries`.
3. Surface a `lastBatch` view (rolled-back index, pre/post state hash) through the dispatcher envelope or a read-only tool.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#get_work_orders:368`; `src/farmbench/tools/registry/observability.ts#getGridStatus:458-546`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/public/ops-runner.ts:56-63`; `src/farmbench/providers/session.ts:821`; `--seed 1` probe fields `observationKeys`, `workOrderViewKeys`, `availableToolsHasBatch`, `checksumFromMidBatchRead`, `ticks: 1460`.
