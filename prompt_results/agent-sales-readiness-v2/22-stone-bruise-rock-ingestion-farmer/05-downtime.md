# Stage 5 — Downtime

**Question:** verify the resulting downtime consumes field-work days and blocks
work orders.

## What the source shows

- `src/farmbench/engine/harvest.ts#applyHarvestDowntime(machines, machineId,
  currentTick, downtimeDays)` computes `readyTick = readyTickAfterDays(...)` and
  sets `readyTick`, `outOfService: true`, `partsStatus: 'ordered'` and a
  `ROCK-<readyTick>` workshop job id on the machine.
- `crop-completion-harvest.ts#applyHarvestCompletion` applies it before harvest
  settlement:
  `machinery = { ...state.machinery, machines: applyHarvestDowntime(...) }`.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  and the scheduler's availability checks refuse an out-of-service machine, so
  the combine cannot be rebound until the machinery Night pass clears `readyTick`.
- `machineGrounded`/`machinery-system.ts` handle the recovery and the shop path.

## Verdict

**Works.** Downtime is a real capability block, not a notice.

## Evidence

Source-verified: `engine/harvest.ts#applyHarvestDowntime`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.
