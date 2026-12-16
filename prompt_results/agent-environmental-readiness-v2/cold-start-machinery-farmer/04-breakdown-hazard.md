# Stage 4 — Breakdown hazard

Question: does the risk convert into actual breakdowns?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts#breakdownHazard(machine, hours)`
  combines condition, age and hours into a base probability, and
  `machineBreakdownProbability(base, {inRegime, neglectUplift, coldRisk})` folds in the
  cold risk and neglect uplift. The result is rolled per machine-tick in
  `createMachinerySystem`, with PPE discounting it through `ppeHazardFactor`.
- **source-verified** a hit marks the machine broken/out of service (`outOfService`,
  `readyTick`), pauses bound work orders, and surfaces a notice with a paid
  `repair_machine` recovery; repair auto-resumes paused orders (lat.md `scheduler#Carry-over
  and resume`).

## Gaps

- The cold contribution is a probability uplift with no recorded cause on the breakdown
  record: after a freeze failure the agent cannot tell cold from wear or neglect.
- Headers roll `headerBreakageHazard` instead of `breakdownHazard`, and their cold risk is
  not passed at all in that branch (prompt caveat territory).

## Fix

- Stamp `breakdownCause: 'cold' | 'wear' | 'neglect'` on the machine record and include it
  in the notice; pass `coldRisk` to the header branch.
