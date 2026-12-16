# Stage 5 — Cold exposure

Question: do machines left out through the freeze realistically degrade and break down?

## What works

- **source-verified** `coldSoakConditionLoss` (`src/farmbench/engine/machinery.ts`, around
  line 1592) scales condition loss with degrees below freezing and the fuel-driven start
  risk, and is skipped for a laid-up machine.
- **source-verified** the same freezing context feeds `coldStartFailureRisk` into breakdown
  probability and the `COLD_WEAR_MULTIPLIER` into wear, so exposure has three consequences
  (condition, breakdown, wear).

## Gaps

- **committed-artifact** the prompt note says a six-night cold-loss cap remains; a capped
  loss means the punishment for leaving equipment out stops growing after about a week,
  weakening the incentive to lay up.
- Only machines in the fuel regime (or `winterExposureEligible`) are exposed, so an
  equipment item without a fuel tank can sit out all winter unchanged.

## Fix

- `src/farmbench/engine/machinery.ts#coldSoakConditionLoss`: replace the fixed-night cap
  with a per-machine cumulative exposure budget that scales with shed availability, and
  extend exposure to tank-less implements.
