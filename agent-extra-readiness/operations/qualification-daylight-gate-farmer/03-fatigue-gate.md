# Stage 3 — Fatigue gate

## Question

Does an over-fatigued operator fail the binding gate rather than bind anyway?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` (line 35) says the scheduler "enforces qualification, truck-slot, and fatigue rules". `lat.md/machinery-labor.md#Labor` (line 23) names `workerAvailable` as the availability gate; `workerAvailable` encodes `fatigue < 90` (`labor.ts:102-109`). `lat.md/tools.md#Observations` (line 23) promises fatigue in `readiness.crew`. The persona explicitly overworks one operator and checks that only *rested* operators bind.

## What works

- **Fresh binding is fatigue-gated.** With a staged worker at fatigue 95, the public `activate_work_order` returns `OPERATOR_EXHAUSTED` with `fatigue: 95` (probe `out-03`). The owner receives the same treatment at `registry-work-order-activation.ts:175-191`.
- **Auto-dispatch uses the availability filter.** `availableOperatorIds` (`scheduler/index.ts:918-928`) filters hired hands through `workerAvailable`, so an over-fatigued hand is not *selected* for a new queued order.
- **Fatigue slows work before the cutoff.** `slipForOperator` (`scheduler/index.ts:142-169`) feeds `slipRate(worker.fatigue, 0)` into productive hours, so partial fatigue reduces output.
- **Recovery exists via `rest_until_fit`.** The night labor pass reduces fatigue by 12 only when `timeOffDays > 0` (`labor-system.ts:623-635`), so the agent can rest an overworked hand.

## What is broken or missing for an AI agent

- **The qualification helper does not carry fatigue.** Probe `out-03`: on the same fatigued worker, `workerAvailableAt8h: false` but `operatorQualifiedForTill: true` and `operatorQualifiedForHarvest: true`. Since `runScheduler` rechecks only `operatorQualifiedForOperation` in its active loop (line 350), fatigue is invisible to that decision.
- **Already-bound active orders ignore fatigue entirely.** Probe `out-03`: an active till order bound to `W-1` at fatigue 95 advanced `progressPct 0 → 100` and became `complete` in a single `end_phase` tick, with the operator's fatigue still 95. The binding is never paused/unbound despite the gate being designed to exclude exhausted operators. This is the suspected "advisory gate" seam, live in the active path.
- **`delegate_work_order` binds a fatigued hand.** Probe `out-03`: `delegate_work_order` on a fatigue-95 worker returns `OK` and leaves the order `queued` with `operatorId: 'W-1'`; `delegateWorkOrder` (`delegation.ts:438-498`) checks manager authority and `isQualified` but never `workerAvailable`/fatigue. The scheduler later reassigns on dispatch (`scheduler/index.ts:638-649`), so the agent's explicit binding intent is silently overridden.
- **The work-order status view does not expose the bound operator's fatigue**, so the agent cannot audit the active-order seam through `get_work_orders`.

## Fix

1. In `runScheduler`'s active loop (`scheduler/index.ts:334-381`), after `operatorQualifiedForOperation`, resolve the bound worker and call `workerAvailable(worker, hours)` (or `fatigue >= 90`); if unavailable, `pauseWorkOrder(order, 'operator', 'operator_exhausted', ...)`, emit a notice, and continue without progressing.
2. Add the same fatigue check to `delegateWorkOrder` before setting `operatorId`, returning `OPERATOR_EXHAUSTED`.
3. Add `operatorFatigue` / `operatorExhausted` to `WorkOrderObservation` (see F5) so the active-order seam is observable.
4. Add a regression test that a fatigue-95 operator bound to an active order does not progress on the next tick.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#runScheduler:334-381,#slipForOperator:142-169,#availableOperatorIds:918-928`; `src/farmbench/engine/labor.ts#workerAvailable:102-109,#updateWorkerDay:67-88`; `src/farmbench/engine/delegation.ts#delegateWorkOrder:438-498`; `src/farmbench/tools/registry-work-order-activation.ts:175-215`; `src/farmbench/engine/labor-system.ts:623-635`; `--seed 1` probe `probes/out-03-fatigue.json`.
