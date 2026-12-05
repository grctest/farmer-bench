# 5 Rest and resume — solo

Evidence: source-verified.

| Path | Exact source | Behaviour |
|---|---|---|
| Sleep parsing | `phase-controller.ts#parseSleepRequest:53` (>1 and ≤30 else null→single phase), `MAX_END_DAY_TRANSITIONS:26` =5 | Multi-day sleep suppresses reflection, wakes on critical alert/bankrupt (`SleepWakeReason:42`); dispatcher `clampSleepToHorizon` (lat `tools#Dispatcher sessions`) |
| Night settlement | `runTick` canonical order (`simulation#Tick ordering`), scheduler Night pass cancels stale paused then dispatches (`scheduler/index.ts`, lat `:59`) | Orders survive rest day when gates permit |
| Resume decision | `carry-over.ts#autoResumeDecision:640` order: past 21-day cap (`AUTO_CANCEL_PAUSED_DAYS`, shared `isPastAutoCancelThreshold`) → cancel; closed agronomic window → cancel; work-window hold (smoke/lightning/trafficability w/ enablingTool); `paused_operator` → hold `WORK_ORDER_PAUSED` unless `allowOperatorResume` (`:714-723`); unmet resumeConditions/missing operator → hold; else resume | Operator pauses never auto-resume — solo owner resuming own order must call `activate_work_order`, which re-runs `autoResumeDecision` (`scheduler.ts:388-421`) and cancels with sunk cost if decision=cancel |
| Sunk cost | `applyResumeCancel:759`: losses debit/cash credit `sunkCostCents = acres × sunkCostPerAcre`, unique notice `RESUME-CANCEL-…` | Zero-cost cancels leave ledger untouched (bit-identical no-ops) |
| Night stale cancel | `scheduler/index.ts:2097` `cancelWorkOrder(carried,'stale_paused_order')`; machine hold 5d (lat `scheduler#Carry-over and resume`) | Releases machine, honest reason |
| Repair/weather recovery | lat `tools#Observations`: breakdown pause alerts name `repair_machine` + `activate_work_order`; `get_action_capacity` publishes `pausedOrders[].predictedClearTick` (`scheduler.ts:242-256`) | Recovery tool named with blocker, no hire required |

Verdict: Pass source path. Owner-operated paused orders stay paused during `rest_until_fit` (tool description `labor.ts:852`; dispatcher sleep does not auto-resume operator pauses per `autoResumeDecision`). SOLO-04 lead (stale-paused suppression for unavailable tools in observation): not confirmed by grep in this audit — marked historical/not re-verified, not a stage blocker because `get_action_capacity`/`get_work_orders` expose raw paused state regardless.
