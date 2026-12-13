# Stage 4 - Breakdown and grounding

Prompt stage 4: do `rollBreakdown`/`machineGrounded` actually remove a slot
(not just a flag), and do paused orders resume on repair?

## What works

- `rollBreakdown` (`src/farmbench/engine/machinery.ts:481-499`) is live from the
  machinery tick (`machinery-system.ts:492`) with a probability built from
  `breakdownHazard`, neglect uplift, cold risk and PPE discount
  (`machinery-system.ts:425-457`; `breakdownHazard` `machinery.ts:345-360`).
- A breakdown is not just a flag: the machine is written `outOfService: true`
  with `readyTick`, `partsStatus` and `workshopJobId`
  (`machinery-system.ts:493-510`), and `capacityResourcesForState` excludes
  `outOfService` machines from the fleet (`capacity.ts:391-398`). The bound
  order pauses with reason `machine breakdown` (`machinery-system.ts:560-580`;
  `scheduler/index.ts:1030`), and the pause is surfaced by the asset watch and
  alerts (`observe-views.ts:2002`, `2016`, `4278-4313`;
  `observe-alerts.ts:3816`).
- `machineGrounded` (`machinery.ts:758-760`, condition < 40) is live in the
  capacity count (`capacity.ts:152-158`, `399`, `412`), dispatch and resume
  (`scheduler/index.ts:1730`, `1809`), the capability verdict
  (`scheduler/machine-capability.ts:187`), dairy (`dairy-operations.ts:600`),
  the asset watch and the repair-resume gate
  (`machinery-system.ts:1115`). Grounded machines are refused by dispatch.
- Paused orders resume after repair: `completeReadyRepairs`
  (`machinery-system.ts:1060-1130`) clears `outOfService` at `readyTick` and
  resumes the persisted `repairResumeWorkOrderIds` when the field is trafficable
  and the operator can resume; the scheduler's breakdown-recovery loop
  (`scheduler/index.ts:1796-1860`) also resumes a serviceable machine.
- A grounded machine stops accruing wear in the machinery pass
  (`machinery-system.ts:347-352`), so it cannot silently wear to zero.

## What is broken or missing

- **A breakdown posts no immediate cost and no notice of its own.** The ledger
  charge happens only when the agent repairs (`machinery-repair.ts:413-440`).
  The order pause and the machine status are the only signals. That is arguably
  correct (a breakdown is a capacity event, not a loss event), but it means
  "breakdown charges finance" is false until the repair call.
- **The grounding threshold is a cliff.** Condition 40.0 is a full slot at rate
  0.8; 39.9 is no slot at all (WB note in stage 3). The agent gets no warning
  band beyond the asset watch's `degraded` label.
- No other gap found: the slot really disappears, the order really pauses, and
  the repair path really resumes it.

## Fix

- Emit a bounded `MACHINE_BROKEN_DOWN` notice (with `repair_machine` as the
  enabling tool and the `readyTick`) when the roll grounds a unit, matching the
  existing `MACHINE_GROUNDED` notice.
- If breakdown should charge finance, post a small fixed downtime loss with a
  once key; otherwise document that repair is the only charge.
