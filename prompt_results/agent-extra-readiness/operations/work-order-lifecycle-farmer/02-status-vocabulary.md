# 2. Status vocabulary

**Question:** is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?

## What the docs promise

`lat.md/scheduler.md#Work orders` names `WorkOrderState` and the lifecycle helpers; the schedule headers (`scheduler.md#Carry-over and resume`) enumerate weather/operator/zone-blocked pauses and the terminal statuses.

## What the code does

- `WORK_ORDER_STATUSES` (`src/farmbench/engine/scheduler/work-orders.ts:127-141`) is:
  `proposed, reserved, queued, active, paused_weather, paused_operator, paused_zone_blocked, complete, cancelled, failed` (10 states).
- `ALLOWED` (`work-orders.ts:578-596`) is typed `Record<WorkOrderStatus, readonly WorkOrderStatus[]>`, so the compiler prevents a missing/extra status key at the transition table.
- `assertWorkOrders` (`src/farmbench/engine/state/invariants.ts:1015`) rejects any order whose `status` is not in `WORK_ORDER_STATUSES`, and also rejects any `operation` not in `WORK_ORDER_OPERATIONS` (`invariants.ts:1018`). This runs on every validated tick and persisted read (`lat.md/invariants.md`).
- The public surface re-exports the constant (`public/engine.ts:956`, `public/engine-operations.ts:203`, `api-manifest.json:241`).
- Known duplication: `TERMINAL_WORK_ORDER_STATUSES` is re-declared as a literal set in `src/farmbench/runner/phase-advance.ts:32` and `src/farmbench/engine/observe-views.ts:143` rather than derived from `WORK_ORDER_STATUSES`.

## Runtime evidence (`probes/probe-vocabulary.seed1.ts`)

- The full matrix over all 10 statuses × 11 transitions (Table in [04-legal-transitions.md](04-legal-transitions.md)) is consistent with `ALLOWED`: no transition accepted outside it, except the idempotent `complete → complete` which returns the same reference by design.
- Observed distinct statuses in the seeded run: `proposed`, `active`, `paused_operator`, `complete` (and `cancelled` when a second order is cancelled). All are in `WORK_ORDER_STATUSES`.
- Source-wide grep shows **no producer** for `paused_zone_blocked`: every `pauseWorkOrder` call site passes `'weather'` or `'operator'`; the only `'zone_blocked'` reference is the pause-kind union (`work-orders.ts:849`). The observation alert branch for that status (`observe-views.ts:7480`) is therefore unreachable without a loaded/persisted state carrying it.

## Verdict

**Yes — complete for every runtime writer, with one unreachable status and duplicated terminal sets.** No runtime code writes a status outside `WORK_ORDER_STATUSES` (the invariant gate would throw a `TypeError` first). `paused_zone_blocked` is accepted but never produced; the two literal `TERMINAL_WORK_ORDER_STATUSES` copies are a drift hazard.

## Fixes

- Export one `TERMINAL_WORK_ORDER_STATUSES` (or `isTerminalStatus`) from `work-orders.ts` and import it in `phase-advance.ts` and `observe-views.ts`.
- Decide `paused_zone_blocked`: wire the zone-block gate to `pauseWorkOrder(order, 'zone_blocked', …)` or remove the status, its `ALLOWED` row and its alert branch.

