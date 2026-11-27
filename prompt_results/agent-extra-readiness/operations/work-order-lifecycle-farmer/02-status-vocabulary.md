# Stage 2 — Status vocabulary

## Question

Is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?

## Intended contract (docs)

`lat.md/glossary.md#Agronomy and markets` defines a work order as a schedulable task. `lat.md/invariants.md#Invariant hub` (line 11) says the hub enforces cross-cutting rules over identifiers and statuses; `lat.md/scheduler.md#Work orders`/`#Carry-over and resume` describe `proposed`/`active` orders and terminal `complete` orders. The prompt names `WORK_ORDER_STATUSES` as the candidate authoritative set.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES:59-70` is a closed 10-value set: `proposed, reserved, queued, active, paused_weather, paused_operator, paused_zone_blocked, complete, cancelled, failed`. Probe1 printed exactly these 10.
- It is enforced at the state gate: `src/farmbench/engine/state/invariants.ts:445` rejects any order whose `status` is not in `WORK_ORDER_STATUSES`, so a persisted work order cannot hold an off-list status.
- `WorkOrderStatus` (line 73) derives from the constant, `ALLOWED` (324–343) is typed over it, and `createWorkOrder` always starts at `proposed` (406). No code writes a `'done'` status to a work order — `done` literals found by grep belong to lifecycle tasks, upkeep items, and finance records, not work orders.
- Terminal statuses are consistently `complete/cancelled/failed` in `work-orders.ts#TERMINAL_ORDER_STATUSES:1133` and `isOverdue` (1140–1149).

## What is broken or missing for an AI agent

- **Terminal-status membership is duplicated, not derived.** Four modules hardcode the same three terminal statuses: `work-orders.ts:1133`, `observe.ts:205`, `phase-advance.ts:32`, and `zone-observation.ts:91` (which carries an explicit "keep in sync" comment). They agree today, but `WORK_ORDER_STATUSES` is not the single source of truth for *terminality*, so a future status addition can silently desynchronize filtering, overdue detection, and commit diagnostics.
- **The docs/persona vocabulary says "done/cancelled" while the runtime says "complete/cancelled".** The audit prompt's own stage 6 phrasing ("done/cancelled order") is not a runtime status; an agent reasoning from prose may look for a `done` status that does not exist.

## Fix

1. Export `TERMINAL_ORDER_STATUSES` and `isTerminalStatus(status)` from `work-orders.ts` and import them in `observe.ts`, `phase-advance.ts`, and `zone-observation.ts` instead of duplicating the set.
2. Keep `WORK_ORDER_STATUSES` as the exported authoritative array (it already is, via `public/engine-operations.ts`) and add a `lat.md/scheduler.md` note that the terminal statuses are `complete/cancelled/failed`, not `done`.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES:59-70`, `#WorkOrderStatus:73`, `#ALLOWED:324-343`, `#TERMINAL_ORDER_STATUSES:1133`, `#isOverdue:1140`; `src/farmbench/engine/state/invariants.ts:445`; grep of terminal sets in `observe.ts#TERMINAL_WORK_ORDER_STATUSES:205`, `phase-advance.ts:32`, `zone-observation.ts:91`; probe1 `STATUSES`.
