# Stage 4 — Breakdown and grounding

Persona step: confirm a breakdown removes a real slot (not just a flag) and paused orders resume on repair.

## Source-verified

`machinery-system.ts#createMachinerySystem` computes `probability = breakdownHazard(machine, hours) * ppeHazardFactor(next)` plus fuel-regime neglect/cold-risk uplift (367–381) and calls `rollBreakdown(seed, day, phase, machineId, probability, yearIndex)` (384–392). On a hit it writes `outOfService: true`, `readyTick: readyTickAfterDays(clock.ticks, 2 or 5)`, `partsStatus`, `workshopJobId` and applies wear (394–407). Grounded machines stop the order (`grounded` set, 284–293 → `pauseWorkOrder(..., 'machine grounded — service required')` at 437–446); breakdowns pause with reason `machine breakdown` (451–465). Notices `MACHINE_GROUNDED` (499–510) and `BREAKDOWN`-family entries are emitted.

`machineGrounded` (`machinery.ts`) is consumed by `capacity.ts:149,217,257`, `scheduler/index.ts:1437,1495`, `dairy-operations.ts:275`. `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` clears `outOfService` at `readyTick` via the scheduled-maintenance path (`machinery-system.ts:830-840`), and `activate_work_order` resumes paused orders when the machine is serviceable (`lat.md/scheduler.md#Carry-over and resume`).

## Runtime probe (seed 1)

All 10 machines set `outOfService:true, readyTick:1000, condition:39` before session creation: `get_action_capacity` → `machines:1, trucks:0` (vs `10,1` baseline). `get_machinery_status` showed `grounded:true, outOfService:true, readyTick:1000`. So grounding removes slots in bulk down to the floor; truck slots go to zero (no floor for trucks).

## What works / what is broken

- **Works**: breakdown/grounding is live, removes real dispatch capacity, pauses real work orders, and posts an agent-visible notice.
- **Broken**: `MACHINE_GROUNDED` has no `enablingTool` in the observation (`NOTICE_TOOL_BY_CODE` in `observe-alerts.ts:2208-2310` maps `MACHINE_BREAKDOWN → repair_machine` but not `MACHINE_GROUNDED`), even though its message says to use `repair_machine`. A text-only agent may miss the recovery path.
- **Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE`; add `MACHINE_GROUNDED` to `NOTICE_TOOL_BY_CODE` test coverage. Also count `serviceableMachines` explicitly in capacity (stage 2 fix).
