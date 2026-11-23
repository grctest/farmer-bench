# Stage 1 — Orientation

## Question

Does the agent see paused orders, their resume conditions, and their age in days before it decides what to do?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (lines 37–41) describes paused orders carrying forward with machine-hold, auto-cancel, and explicit resume rules, re-validated against the agronomic window and the order's own resume conditions. `lat.md/tools.md#Observations` (lines 19–24) says `buildObservation` projects work orders, alerts, deadlines, and notices so the agent can act; it also names a `paused_operator` recovery alert. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says generated schemas expose the handler argument surface for high-traffic tools.

## What works

- All nine relevant tools are registered and morning-available at seed 1: `get_observation`, `get_action_capacity`, `start_work_order`, `activate_work_order`, `pause_work_order`, `cancel_work_order`, `set_resume_conditions`, `get_work_order_resume`, `resume_work_order` (`probe-07-explore.ts` → `exposure`).
- `buildObservation` is live and shows a paused order's `status`, `pausedReason`, `priority`, `dueDay`, `machineId`, `operatorId`, and an alert with an enabling hint: *"till order WO-001 is paused by weather — check conditions and call activate_work_order to resume"* (spot-check probe).
- `get_action_capacity` exposes `pausedOrders[]` with `status`, `pausedDay`, and a read-only `predictedClearTick` (`src/farmbench/tools/registry/scheduler.ts:190-204`), plus `resumeTelemetry` (`:230-231`). This is the only agent-visible surface for pause age.
- Generated schemas for `resume_work_order` and `set_resume_conditions` do expose `conditions`, `soilTempC`, `soilMoistureMm`, `windMps`, and `rainNextTicks` (`probe-07-explore.ts` → `schema_*`: 326 properties each), so a native tool caller can express the enabling arguments.

## What is broken or missing for an AI agent

- **No resume conditions in any read view.** `WorkOrderObservation` (`src/farmbench/engine/observe.ts:383-404`) omits `resumeConditions`, `pausedDay`, `stale`, and `overdueBumps`; the projection at `:1583-1605` copies only the 13 listed fields. Probe: `obsWorkOrderKeys` lacks both age and conditions. `get_action_capacity.pausedOrders[]` also omits the conditions. An agent cannot inspect what a prior call to `set_resume_conditions` recorded without re-calling the setter, which echoes the value (`scheduler.ts:977`).
- **The alert recommends the bypass tool.** For a weather pause the observation says to call `activate_work_order` (`observe.ts:1640-1641`), but that handler never consults `autoResumeDecision` or `resumeConditionsMet` (`registry-work-order-activation.ts:60-...`, decision-free branch at `:104`). Probe: an order with `resumeConditions:{min_soil_temp:99}` is resumed to `active` by `activate_work_order` with `OK`.
- **Age is in a capacity tool, not the observation.** `pausedDay` is only reachable through `get_action_capacity`, not through `get_observation`/`get_work_orders`, so an agent reading its normal briefing cannot tell how close a pause is to the 21-day cancel horizon.
- **The generated schema is not a usable contract.** `fallbackArgKeysFor` merges 326 generic keys into every schema without a `resume_work_order` entry (`input-schema-fallbacks.ts:376-383`, `COMMON_TOOL_ARG_KEYS:251-373`); the JSON table has entries for `get_work_order_resume`/`get_action_capacity` but not for `set_resume_conditions`/`resume_work_order`. The agent sees a fishing-expedition schema rather than a typed `{conditions}` / `{soilTempC,...}` contract.

## Fix

1. Add `pausedDay`, `resumeConditions`, `stale`, and `overdueBumps` to `WorkOrderObservation` and populate them in the `buildObservation` projection (`observe.ts:383-404,1583-1605`).
2. Change the paused-weather alert to name `get_work_order_resume` + `resume_work_order` with observed arguments, not `activate_work_order` (`observe.ts:1640-1641`).
3. Give `set_resume_conditions` and `resume_work_order` hand-written closed input schemas in `tools/registry/scheduler.ts` so the four resume gates and the observed-condition tuple are typed and individually required where relevant; add them to `TOOL_ARG_KEYS_BY_NAME` rather than relying on `COMMON_TOOL_ARG_KEYS`.

## Evidence citations

`src/farmbench/engine/observe.ts:383-404,1583-1605,1640-1641`; `src/farmbench/tools/registry/scheduler.ts:190-204,230-231,924-980`; `src/farmbench/tools/registry-work-order-activation.ts:60,104`; `src/farmbench/tools/input-schema-fallbacks.ts:251-383`; `lat.md/scheduler.md#Carry-over and resume`; `lat.md/tools.md#Observations`; probes `probe-07-explore.ts` and the inline observation/activation spot checks.
