# Stage 1 - Orientation

## What the agent can see before acting

- `Observation.carryover?: CarryoverObservation` (`src/farmbench/engine/observe.ts:2286`, built by `carryoverObservation` `:3130-3160`, included at `:3671`). Per order: `status`, `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `windowOpen`.
- `Observation.workOrders` with `WorkOrderObservation` (`observe.ts:1651`): `status`, `pausedReason`, `pausedDay`, `pausedYearIndex`, `resumeConditions`, `priority`, `dueDay`, `dueYearIndex`, `stale`.
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:192`) adds `pausedOrders` with `predictedClearTick` from the forecast (`:247-261`) and `resumeTelemetry` (`:332-333`).
- `get_observation` also carries `phaseLocks` (three-strike locks) through `withObservationRounds` (`dispatcher.ts:1559`).

## What works

The day counters and the bump budget are published (`bumpCap`, `overdueBumps`, `autoCancelDays`, `machineHoldRemainingDays`), so the agent can act before the TTL cancels an order. This is the strongest part of the slice.

## What is missing

- `autoCancelDays` is always the paused TTL (`AUTO_CANCEL_PAUSED_DAYS`), even for an overdue-only order whose horizon is `OVERDUE_AUTO_CANCEL_DAYS` (F3).
- No field reports the pending overdue cancel date itself (`dueDay + OVERDUE_AUTO_CANCEL_DAYS`); the agent must add it up.
