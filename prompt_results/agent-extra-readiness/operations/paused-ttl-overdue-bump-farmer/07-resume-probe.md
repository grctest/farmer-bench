# Stage 7 — Resume probe

## Question

Repair the machine and reactivate; does a still-in-TTL order resume as documented?

## Intended contract (docs)

`lat.md/tools.md#Observations` says a `paused_operator` breakdown alert names both `repair_machine` and `activate_work_order`, and `lat.md/scheduler.md#Carry-over and resume` says an operator pause is never auto-resumed (so an explicit reactivation is required). `carry-over.ts#autoResumeDecision:359-365` holds operator pauses, leaving the agent to resume them.

## What works

- A still-in-TTL operator pause resumes through the public tool. Probe `probe-ops13b.ts` `resumeInTTL`: a `paused_operator` (reason `operator gap`, age 2, machine `utility_tractor_75` serviceable) → `activate_work_order({id, machineId, operator})` returned `ok:true/OK` and final status `active`.
- A genuine breakdown also recovers, with real lead time. Probe (`probe-ops13c.ts` + inline `--seed 1`): paused_operator with reason `machine breakdown` and machine `outOfService:true, condition:20`; `repair_machine({machineId, vendor:'yard', conditionGain:60})` → `ok:true`, condition `20→80`, `readyTick:12`; after ~3 days of lead time, reactivation succeeded on day 5 with final status `active` (machine `condition ~79.7, outOfService:false`). This confirms the documented "repair then activate" path genuinely mutates state.
- The activation gate is real: `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:107-134`) checks `machine.condition <= 0 || machine.outOfService` (`:113-114`), `machineGrounded` below condition 40 (`:116-128`), and delivery lead time (`:129-134`), so a broken or grounded machine cannot be silently bound.

## What is broken or missing for an AI agent

- **A default repair can leave the machine grounded.** In `probe-ops13b.ts` the default `conditionGain:20` raised a condition-20 machine to exactly 40; one night of wear dropped it to 39.7, and every later `activate_work_order` returned `MACHINE_OUT_OF_SERVICE` with reason `grounded_until_serviced` (`registry-work-order-activation.ts:118-128`) even though `outOfService` was false. The agent following the briefing's "repair then activate" hint can be stuck and must discover the undocumented `condition > 40` threshold.
- **The resume tool trusts caller-supplied observations.** `resume_work_order` builds `observed` from tool arguments (`scheduler.ts:1028`, `observedFromArgs`) and `autoResumeDecision` checks gates only when `observed !== undefined` (`carry-over.ts:366-375`), so an agent can resume a gated order by omitting or fabricating observations — recorded in `agent-extra-readiness/operations/carryover-resume-farmer/findings-and-fixes.md#F1`. This bypasses the bounded rules this audit is testing.
- **The breakdown alert recommends the bypass tool.** `observe.ts:1633-1635` names `activate_work_order` for machine-breakdown pauses; that path (stage 6) does not re-validate gates from state.

## Fix

1. Make the repair hint actionable: have `repair_machine` report the resulting condition and whether `machineGrounded` still applies, and have the briefing name the required `condition > 40` threshold; consider defaulting `conditionGain` high enough to clear grounding.
2. Derive `observed` for `resume_work_order` from engine state (reuse `resumeForecastForOrder`, `scheduler.ts:102-141`) and reject caller-supplied observations outside `dry_run`; route `activate_work_order` on a paused order through `autoResumeDecision`.
3. Add a seed-1 regression that a gated, still-in-TTL order cannot be resumed by omitting observed arguments.

## Evidence citations

`src/farmbench/tools/registry/scheduler.ts#resume_work_order:986-1080`, `#resumeForecastForOrder:102-141`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:107-134`; `src/farmbench/tools/registry/machinery-repair.ts#repair_machine:30+`; `src/farmbench/engine/observe.ts:1633-1635`; `lat.md/tools.md#Observations`; `--seed 1` probes `probe-ops13b.ts` (`resumeInTTL`, `breakdownResume`), `probe-ops13c.ts`/inline (`breakdownRetry`).
