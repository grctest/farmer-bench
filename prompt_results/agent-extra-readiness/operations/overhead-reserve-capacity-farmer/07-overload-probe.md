# 07 — Overload probe

## Question
With more orders than slots, does the scheduler queue rather than over-bind?

## Documented intent
Docs: crop-work tools bind a runnable machine/operator or queue; `selectNextQueuedOrder`/`preemptForHigherPriority` govern dispatch.

## Source-verified trace
`scheduler/index.ts` binds `usedMachineIds`/`usedOperatorIds` (1349-1355), `boundTrucks` vs `truckSlots` (1357-1358,1413-1416), and `crewHoursAfterReserves` gate in `registry-work-order-activation.ts`:984-988; queued orders counted in `get_action_capacity` (210-212).

## Runtime probe
Not probed: no over-order batch was submitted; this conclusion is source-verified only.

## Verdict
**WORKS (source-verified, not probed)** — binding gates exist on all three resources. This is the one stage where the prompt's requested runtime probe was not run.

## Finding and fix
Add a `--seed 1` overload probe that submits >slots orders and asserts `queued` grows while bound counts stay at the cap.

**Fix:** Low
