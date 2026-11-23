# Stage 1 — Orientation

## Question

Before a scheduling pass, can an agent see queued orders, priorities, coverage `cellM` and per-zone progress?

## Intended contract (docs)

`lat.md/tools.md#Observations` — `buildObservation` projects work orders into one `Observation`; `lat.md/tool-domains.md#Work-order tools` — work-order tools expose create/activate/pause/resume/cancel; `lat.md/scheduler.md#Work orders` — a work order tracks operation, field/zone, progress, status and resume conditions. `lat.md/simulation.md#Phase clock` — four phases per day, interactive rounds gated by phase.

## What works

- Queued/active/paused orders are visible: `buildObservation:1583-1605` maps every non-terminal order with `id`, `operation`, `fieldId`, `status`, `priority`, `dueDay`, `progressPct`, `machineId`, `operatorId`, `acres`, `enterpriseId`.
- Zone truth is additive and present when populated: `zoneWorkOrderSlice` contributes `zoneId`, `zoneProgress`, `doneAcres` (probe `I_OBS_WORKORDER_KEYS` confirms all three appear).
- A paginated raw read exists: `tools/registry/observe.ts#get_work_orders:368-387` returns `state.workOrders` with cursor/limit, so the full record (including `coverage.doneRuns`) is reachable through a tool call.
- `listTools()` reports 427 tools including `get_work_orders`, `get_grid_status`, `get_field_status` (probe §H); phase gating is `*`/M-A-E as declared.

## What is broken or missing for an AI agent

- No `cellM` in any agent-facing projection (probe `hasCellM=false`); the resolution that determines whether a cell mask exists is invisible.
- No `doneRuns` in the observation (`hasDoneRuns=false`); `workOrderCoverageView` (work-orders.ts:978-994), the helper that would expose them, has no `src/` caller (F5).
- No cap/fallback indicator (`hasFallbackNote=false`) and no dedicated coverage tool (§H), so the agent cannot tell that a cap — not resolution — selected permille bands.
- `get_work_orders` returns raw runs without annotation, so even the diligent agent sees numbers, not an explanation.

## Fix

Add `cellM`, a bounded `doneRuns` summary and `coverageFallbackReason` to `WorkOrderObservation` by calling `workOrderCoverageView` from `buildObservation:1583-1605`; surface the F2 notice in the same field; document the fields in `lat.md/tools.md#Observations`.

## Evidence citations

`lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/scheduler.md#Work orders`; `src/farmbench/engine/observe.ts#WorkOrderObservation:386-404`, `#buildObservation:895,1583-1605`; `src/farmbench/tools/registry/observe.ts#get_work_orders:368-387`; `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView:978-994`; probes `I_OBS_WORKORDER_KEYS`, `H_TOOLS`. Findings F5, F8.
