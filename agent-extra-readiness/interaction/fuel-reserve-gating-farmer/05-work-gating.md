# Stage 5 — Work gating

## Question

Does a work order bind and run with an empty tank, or does the scheduler pause it until refuel?

## Intended contract (docs)

`lat.md/scheduler.md#Work scheduling#Scheduling loop` (lines 31–35) says `runScheduler` gates crop completion and enforces qualification, truck-slot and fatigue rules. `lat.md/tool-domains.md#Work-order tools` (lines 25–29) says crop-work tools bind a runnable machine/operator or queue rather than silently charging an order that never runs. `lat.md/scheduler.md#Carry-over and resume` (lines 37–41) says an operator pause is never auto-resumed and unmet gates hold until fresh conditions are observed.

## What works

- **Refueled tanks do gate work after the draw.** With a 4 L tank, the seed-1 till order progressed once (5.497 h) and then paused with `status: paused_operator`, `pausedReason: "machine refuel — tank dry"`, `pausedDay: 1`, at 86.4% progress (`src/farmbench/engine/machinery-system.ts:189-201`). The dry order does not continue burning on later ticks: tank stays 0 across the following ticks.
- **A recovery path exists, just not where the resume tools advertise it.** After `refuel {litres:70}` then `activate_work_order {id, machineId, operatorId}`, the paused order went `active` at 86.4%, completed on later ticks, and the tank ended at 63.55 L (probe3). The resume branch is `src/farmbench/tools/registry-work-order-activation.ts:727-728,760-761`.
- `get_observation` does surface the raw reason for the paused order (`work_order:WO-001` → `"machine refuel — tank dry"`), so an attentive agent can infer the need to refuel.

## What is broken or missing for an AI agent

- **No pre-bind fuel gate.** `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/work-orders.ts`, `src/farmbench/engine/scheduler/carry-over.ts` and the work-order tools contain no `fuelTankL`/fuel check. With no tank at all (`fuelTankL: null`), seed-1 `start_work_order(till) → activate_work_order` produced `active → complete` in two ticks with `tank: null` throughout and two `fuel` ledger debits (6,597¢ and 6,000¢). The order binds, runs and settles with no physical fuel.
- **The dry pause is misclassified as an operator pause.** `src/farmbench/engine/machinery-system.ts:194-200` calls `pauseWorkOrder(order, 'operator', 'machine refuel — tank dry', …)`. Consequently `get_work_order_resume` returns `{allowed:false, action:'hold', decisionCode:'WORK_ORDER_PAUSED', reason:'operator pauses are never resumed automatically'}` and `resume_work_order` returns `WORK_ORDER_PAUSED` **even after the tank is refilled to 70 L** (probe2 `recovery.refill → recovery.resume → orderAfterResume` still `paused_operator`).
- **The resume tools carry no fuel state.** `get_work_order_resume` (`src/farmbench/tools/registry/scheduler.ts:849-919`) and `resume_work_order` (986-1080) pass only `currentDay`, `windowOpen`, `operatorAvailable` into `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:330`); the probe's `fuelPhraseInResume: false` confirms neither response mentions fuel/tank/refuel. There is no dedicated dry-fuel recovery tool.
- **The observation alert omits the enabling tool.** `src/farmbench/engine/observe.ts:908-917` gives `repair_machine`/`activate_work_order` hints for breakdowns and `activate_work_order` for weather, but a dry-tank pause falls through to the bare reason string (stage 1).

## Fix

1. Add a fuel gate at bind/activation time in `src/farmbench/tools/registry-work-order-activation.ts` and/or `src/farmbench/engine/scheduler/index.ts`: an order with a bounded machine whose usable fuel is below the planned burn should queue with `enablingTool: 'refuel'` instead of activating and burning nothing.
2. Give dry tanks their own pause reason kind (e.g. `paused_fuel`) rather than `'operator'` at `src/farmbench/engine/machinery-system.ts:194-200`, and teach `autoResumeDecision` / `resume_work_order` (`carry-over.ts:330`, `registry/scheduler.ts:898-917,1029-1057`) to re-check `fuelTankL` before holding.
3. Extend `get_work_order_resume` data with `fuelTankL`, `fuelCapacityL`, `requiredL`, `enablingTool: 'refuel'`, and add a named dry-fuel branch to the observation alert at `observe.ts:908-917`.

## Evidence citations

`src/farmbench/engine/machinery-system.ts:85-92,160-171,189-201`; `src/farmbench/engine/scheduler/index.ts#runScheduler:980-1275`; `src/farmbench/tools/registry-work-order-activation.ts:104-105,727-728,760-761`; `src/farmbench/tools/registry/scheduler.ts#get_work_order_resume:849-919`, `#resume_work_order:986-1080`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:330`; `src/farmbench/engine/observe.ts:893-919`; probes `fuel-probe.out2.json` fields `stage45.ticks`, `stage45.pausedOrder`, `stage45.resume`, `stage45.unrefueled`; `fuel-probe2.out.json` field `recovery`; `fuel-probe3.out` (stdout) fields `dry`, `reactivate`, `after`.
