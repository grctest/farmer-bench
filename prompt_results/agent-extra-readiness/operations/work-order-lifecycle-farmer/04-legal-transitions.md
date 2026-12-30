# 4. Legal transitions

**Question:** does each documented operation move an order along a permitted edge?

## The transition table

`ALLOWED` (`src/farmbench/engine/scheduler/work-orders.ts:578-596`) is the only transition authority:

| from | permitted next statuses |
|---|---|
| `proposed` | `reserved`, `queued`, `cancelled` |
| `reserved` | `active`, `queued`, `cancelled` |
| `queued` | `reserved`, `active`, `cancelled` |
| `active` | `queued`, `paused_weather`, `paused_operator`, `paused_zone_blocked`, `complete`, `cancelled`, `failed` |
| `paused_weather` / `paused_operator` / `paused_zone_blocked` | `active`, `cancelled`, `failed` |
| `complete` / `cancelled` / `failed` | — (none) |

Every helper calls `assertTransition(order, next)` as its first statement:
`reserveWorkOrder` (L739), `activateWorkOrder` (L764), `activateManualWorkOrder` (L792), `queueWorkOrder` (L822), `pauseWorkOrder` (L847), `resumeWorkOrder` (L873, status precondition before the transition), `cancelWorkOrder` (L901), `failWorkOrder` (L913), `completeWorkOrder` (L1565).

## Live tool → helper chain

| Tool | Handler | Transition |
|---|---|---|
| `start_work_order` | `createOperationWorkOrder` (`registry-work-orders.ts`) / `maybeActivateCropWorkOrder` | new order is `proposed`; optional `queueWorkOrder` when it cannot bind |
| `activate_work_order` | `activateOperationWorkOrder` (`registry-work-order-activation.ts:143`) | `reserveWorkOrder` (`proposed → reserved`) → `activateWorkOrder` (`reserved → active`); paused orders go through `resumeWorkOrder` |
| `pause_work_order` | `pauseWorkOrder(order, 'operator', ...)` (`registry/scheduler.ts:492`) | `active → paused_operator` |
| `resume_work_order` | `resumeWorkOrder` (`registry/scheduler.ts:1440`) | `paused_* → active` |
| `cancel_work_order` | `cancelWorkOrder` (`registry/scheduler.ts:544`) | `{active, paused, proposed, queued, reserved} → cancelled` |
| `verify_field` | `createWorkOrder` → `reserveWorkOrder` → `activateWorkOrder` → `advanceWorkOrder` → `completeWorkOrder` | full lifecycle in one call |
| scheduler tick | `runScheduler` over `status === 'active'` (`scheduler/index.ts:746`) → `advanceWorkOrder` (`index.ts:1135`) → `completeWorkOrder` when 100 % | `active → complete` |
| herd muster | `activateHerdWorkOrder` (`herd-work.ts:478`) + `settleHerdWorkOrder` (`herd-work.ts:435`) | `proposed → queued → active → complete` |
| night carry-over | `autoResumeDecision` + `resumeWorkOrder` / `cancelWorkOrder` (`scheduler/index.ts:1870-1990`) | paused → active / cancelled |

## Runtime evidence (`probes/probe-vocabulary.seed1.ts` matrix, `probe-lifecycle.seed1.ts`)

- Seed-1 live walk on a `till` order: `proposed` (`start_work_order`) → `active` (`activate_work_order`) → `paused_operator` (`pause_work_order`) → `active` (`resume_work_order`) → `complete` (next scheduler tick, `end_phase`). Every edge is in the table.
- The 10-status × 11-operation matrix matched `ALLOWED` on every legal edge: e.g. `proposed` accepted `reserve`, `queue`, `cancel`; `active` accepted `queue`, `advance`, `complete`, `cancel`, `fail`, all three pauses; `paused_*` accepted only `resume`/`cancel`/`fail` (plus `complete` after the probe supplied `progressPct: 100`); terminal rows accepted nothing except the idempotent `complete → complete`.
- Off-list edges returned `FarmBenchError('LIMIT_REACHED')`, e.g. `queued → paused_weather`.

## Known bypass

`createWinteriseIrrigationWorkOrder` writes `status: 'complete'` directly onto a freshly `proposed` order (`registry-work-orders.ts:2749-2752`) without calling `completeWorkOrder`, so the `proposed → complete` edge enters state without `assertTransition`. See finding F-01 in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Yes for every tool-driven path; one direct-write bypass and one unreachable status.** All documented operations move along permitted edges through `assertTransition`, and the negative matrix agrees exactly with `ALLOWED`.

## Fixes

- Route the winterise recorded-only completion through `completeWorkOrder` (or a dedicated `assertTransition`-backed helper) — F-01.
- Wire or remove `paused_zone_blocked` — F-05.

