# Stage 3 — Wear

## Question

After real work through `end_phase`, does `applyMachineWear` decay condition, and does capacity respond before grounding?

## Intended contract (docs)

`lat.md/machinery-labor.md#Machinery wear` (line 11) states that machines accumulate hours, lose condition and need service or repair, with `applyMachineWear` updating condition and `machineGrounded` gating availability. `lat.md/scheduler.md#Scheduling loop` (line 35) says `createSchedulerSystem` wraps `runScheduler`, "posts fuel and wear ledger costs", and applies wear. `lat.md/scheduler.md#Capacity` ties the serviceable fleet to slots.

## What works

- Wear is live on two caller chains: `src/farmbench/engine/machinery-system.ts#createMachinerySystem:118` calls `applyMachineWear` at lines 198 (breakdown, wearFactor 2) and 212 (normal work); `src/farmbench/engine/scheduler/index.ts#runScheduler` calls it at line 1178 on completed progress.
- probe1 started and activated a real `till` work order through `start_work_order`/`activate_work_order` then ran 12 `end_phase`s. `utility_tractor_75` went from condition 65.0 / 3,200 h → 64.75 / 3,205 h at activation → 64.449 / 3,211.018 h after 12 phases; `get_machinery_status` exposed the decayed values. This is real state mutation, not a notice.
- Wear posts real cost through `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:931`: probe1's `repairs` ledger balance rose 0→500→4,862 and total postings 1→5→18 across the worked phases; `get_observation.activity.postings` exposes the postings.
- `applyMachineWear` (`src/farmbench/engine/machinery.ts#applyMachineWear:129`) recomputes `resaleValueCents` from a stable full-condition basis, so wear reduces NAV inputs, not just a flag.

## What is broken or missing for an AI agent

- **Capacity does not respond gradually to condition.** `capacityResourcesForState` counts a machine as serviceable whenever `condition > 0 && !grounded && !outOfService` (`capacity.ts:62-68`); `machineGrounded` (`machinery.ts:325`) is a hard condition `< 40` gate. probe1's wear from 65→64.449 left slots at 11, and probe4's year trace left slots at 10 until condition crossed 40, then dropped to 9/8. There is no continuous degradation of slot count with condition — only a cliff at 40 and at 0. The docs' "capacity follows machine condition" is true only at those two thresholds.
- **A machinery-system-only advance shows no cost.** probe4 (365 machinery ticks with re-armed orders) posted 0 repair cents because `postWorkOrderCosts` lives in the scheduler, not the machinery system. A consumer that drives the machinery system directly sees decay with no finance; only the full dispatcher path charges it.

## Fix

1. If partial degradation is intended, make `capacityResourcesForState` weight or tier serviceable machines by condition band (`machineWorkRateFactor` at `machinery.ts:157` already models a condition-band rate) instead of a binary 40-point cliff; otherwise document that capacity is binary and only changes at grounding.
2. Keep the scheduler as the single cost-posting choke point and document that direct machinery-system ticks are a diagnostic, not a settlement path (or move wear-cost posting into `applyMachineWear`'s caller for parity).

## Evidence citations

`src/farmbench/engine/machinery.ts#applyMachineWear:129`, `#machineWorkRateFactor:157`, `src/farmbench/engine/machinery-system.ts:198,212`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:931,1178`, `src/farmbench/engine/scheduler/capacity.ts:62-68`, `src/farmbench/engine/machinery.ts#machineGrounded:325`; `--seed 1` `probe1.ts` (`snapshots[2..3]`), `probe4.ts` (`year.samples`).
