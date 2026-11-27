# Stage 1 — Orientation

## Question

Before acting, does the agent see paused/overdue status, the day counters, and the resume rules it must respect?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41) names `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, and `autoResumeDecision` as the bounded rules. `lat.md/tools.md#Observations` says the briefing exposes work orders and enabling notices, and that a `paused_operator` breakdown alert names `repair_machine` and `activate_work_order`. `lat.md/simulation.md#Phase clock` states Night is non-interactive.

## What works

- The compact `buildObservation` work-order view does expose `status`, `pausedReason`, `priority`, and `dueDay` (`src/farmbench/engine/observe.ts#WorkOrderObservation:384-398`, projection at `:1583-1605`). Probe `probe-ops13b` observed exactly these for a seeded paused+overdue order: `{status:'paused_operator', pausedReason:'operator gap', priority:3, dueDay:-2}`.
- `get_work_orders` (`src/farmbench/tools/registry/observe.ts:366-388`) returns the raw `WorkOrderState`, and the probe confirmed it carries `pausedDay`, `overdueBumps`, `pausedYearIndex`, `priority`, `status` — the day counter and bump count *are* reachable through a read-only tool.
- `get_action_capacity` publishes a `pausedOrders` slice with `pausedDay` and a `predictedClearTick` readout, plus `resumeTelemetry` (`src/farmbench/tools/registry/scheduler.ts:190-204,229-231`), confirmed by the probe (`capacityDataKeys` included `pausedOrders`, `pausedWeather`, `resumeTelemetry`).
- `get_work_order_resume` publishes the rule number itself as `autoCancelPausedDays: 21` (`src/farmbench/tools/registry/scheduler.ts:885,915`) and calls `autoResumeDecision` on real state (`:898-902`).

## What is broken or missing for an AI agent

- **The briefing hides the three decision-grade counters.** Probe `probe-ops13b`: `observationWorkOrderKeys` had neither `pausedDay`, `overdueBumps`, `resumeConditions`, nor `stale`. The agent cannot tell from its briefing how close a pause is to the TTL or how much bump budget is left; it must pay an extra raw-dump tool call.
- **The one hint it gets is misleading.** The queued/paused alert text quotes `priority` and `dueDay` but not `pause age` (`observe.ts:1628-1650`). For a weather pause it recommends `activate_work_order` (`:1640-1641`), which is the bypass path documented in `agent-extra-readiness/operations/carryover-resume-farmer/findings-and-fixes.md`.
- **The read tool's advice disagrees with the live night pass.** For an overdue paused order the probe returned `get_work_order_resume → {action:'cancel', decisionCode:'WEATHER_WINDOW_CLOSED', sunkCostCents:0, autoCancelPausedDays:21}` because `windowOpen` is derived as `day <= dueDay` (`scheduler.ts:900`), while the night TTL uses `>= 21` days — the agent is told "cancel" while a different rule will fire later.
- Night cannot be observed as a phase (probe: evening → next morning, ticks +2), so the agent cannot watch the bump happen; it only sees the resulting `OVERDUE_ORDER` notices and priority change.

## Fix

1. Add `pausedDay`, `overdueBumps`, `resumeConditions`, and `stale` to `WorkOrderObservation` (`observe.ts:384-398`) and its projection (`:1583-1605`), plus a compact `pauseAgeDays` / `bumpsRemaining` field on the paused/queued alert.
2. Align `get_work_order_resume`'s `autoCancelPausedDays` and decision with the night pass (see stage 6) so the briefing and the mutating path agree.
3. Publish the last night's `OVERDUE_ORDER` bump/cancel notice in the briefing's notice slice, which already carries capped notices.

## Evidence citations

`src/farmbench/engine/observe.ts#WorkOrderObservation:384-398`, `:1583-1605`, `:1628-1650`; `src/farmbench/tools/registry/observe.ts:366-388`; `src/farmbench/tools/registry/scheduler.ts:190-204`, `:849-919`; `lat.md/scheduler.md#Carry-over and resume:41`; `--seed 1` probe fields `observationWorkOrderKeys`, `getWorkOrdersFirstKeys`, `capacityDataKeys`, `getWorkOrderResume`.
