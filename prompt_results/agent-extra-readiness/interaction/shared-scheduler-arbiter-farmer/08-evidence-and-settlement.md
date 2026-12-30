# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that every enterprise's orders make progress, or is arbitration cosmetic?

## Contract

`lat.md/runner-scripts.md#Scripted farm driver` describes the committed fixed-seed 365-day reference result at `docs/reference/scripted-year-baseline.json`; `lat.md/scheduler.md#Economy, information and capacity` describes how preemption, resume and capacity derive from persisted state.

## What the evidence shows

### Committed seed-1 reference artifact (`artifact-verified`)

`docs/reference/scripted-year-baseline.json` seed 1 attempt:

| Field | Value |
|---|---|
| outcome | `completed` |
| openingNavCents | 35,110,638 |
| terminalNavCents | 12,064,668 |
| profitCents | -23,045,970 |
| harvestedCropLots | 0 |
| finalHash | `362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b` |

The artifact is a deterministic year-scale result for the scripted dispatcher path, but it carries **no per-enterprise queue, priority, starvation or completion breakdown**. For this lens it cannot evidence "every enterprise's orders make progress", only that the dispatcher path runs and settles to a completed outcome.

### Short probes (`probe-verified`, seed 1)

- Dispatch ordering: a priority-9 order dispatches and completes before a priority-0 order on the same field; both reach 100% progress (see [06-dispatch-loop.md](06-dispatch-loop.md)).
- Preemption: a priority-10 queued order displaces an active priority-0 order and the displaced order keeps 35% progress (see [04-preemption.md](04-preemption.md)).
- Starvation: with a priority-9 arrival every tick, the priority-0 order stays at 0% after 60 ticks — arbitration is real, but the fairness escape is defeated (see [07-starvation-check.md](07-starvation-check.md)).
- Plan intake: `record_farm_plan` leaves `workOrders` empty (see [02-plan-intake.md](02-plan-intake.md)).

### Observable telemetry that exists

- Per queued order: `fairness: { waitTicks, waitDays, starvationWaitTicks, longestWaiting }` (`src/farmbench/engine/observe-views.ts:7383`).
- Per order: `priority`, `enterpriseId`, `domain`, `pausedReason`, `stale`, `dueDay`, `createdTick` (`WorkOrderObservation`, `observe.ts:2858`).
- `get_action_capacity`: queue depth (`workOrders`, `queued`, `pausedWeather`, `active`) and per-paused-order `predictedClearTick`.
- `extendedSystems.resumeTelemetry.priorityOverrides` counts `reorder_work_order` overrides (`carry-over.ts#recordPriorityOverride`).

### Telemetry that is missing

- No aggregate per-enterprise fairness/dispatch counters (queued, dispatched, completed, max wait, preempted, starvation-promoted).
- No starvation-promoted counter and no event when the 40-tick escape fires (so a probe or an operator cannot tell whether the escape changed a dispatch decision).
- The reference artifact has no scheduler-fairness fields.

## Verdict for this stage

Arbitration is **not cosmetic** — orders really dispatch, preempt, progress and settle — but the fixed-seed year currently provides **no evidence** of per-enterprise progress, and the only fairness mechanism that exists is defeated under sustained load. A full 365-day multi-enterprise dispatcher run was not performed (see the limitation in [verification.md](verification.md)); the year-scale evidence here is the committed artifact plus the short probes.

## Fix

- Add a `schedulerFairness` readout (per `enterpriseId`: queued, active, completed, maxWaitTicks, preempted, starvationPromoted) to `buildObservation`/`get_action_capacity`, and include it in the reference-year artifact's attempt record.
- Emit a `STARVATION_PROMOTED` event (or counter) when `selectNextQueuedOrder` uses the age escape, so fairness decisions are auditable in the ledger/notices.
- After fixing F1, add a long-horizon (or scaled) fairness regression to `scripts/check-reference-year.ts` so the year artifact can fail on starvation regressions.
