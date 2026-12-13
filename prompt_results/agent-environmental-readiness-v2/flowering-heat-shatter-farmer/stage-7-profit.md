# Stage 7 - Profit

Does a fixed-seed 365-day year reward dodging anthesis heat and shatter losses, or are
these factors cosmetic?

**Status: consequential by construction; magnitude not measured.**

## Source trace

- Losses reduce harvested bushels (stage 6) and therefore revenue; the costs of seed,
  field work and harvest are still posted.
- Timing interacts with `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`
  and the frost curves.
- Season driver: `farmbench run --driver scripted_farm_year` with
  `docs/reference/scripted-year-baseline.json`. Not run here.

## What works

- Avoiding a hot flowering window and harvesting promptly can change the outcome, so a
  policy can in principle be rewarded.
- The shatter curve is calibrated and live (F-05), and the stage mismatch was fixed
  (F-04) per the post-remediation notes.

## Caveats

- H-1 makes the heat outcome close to a coin flip on the first hot day; that adds
  variance without a smooth gradient to learn from.
- H-3: the declared heat extreme is unreachable, so a "heat year" narrative is driven
  by the milder live band.
- The post-remediation note records that profit in the scripted driver is an
  injected-yield proxy; this audit did not measure a heat-attributable profit delta.

## Verdict

Consequential by construction, not measured. Fix H-1 before drawing profit conclusions.
