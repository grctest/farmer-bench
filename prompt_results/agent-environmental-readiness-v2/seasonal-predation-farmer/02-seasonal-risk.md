# Stage 2 - Seasonal risk

`predationRisk`, `PREDATOR_PROFILES`, and the seeded seasonal bands.

## What works

- `PREDATOR_PROFILES` (`predation.ts:39-77`) publishes four predators (coyote,
  fox, raptor, feral dog) each with a peak day, spread, kill and injury
  probability and legal status.
- `predationRisk` (`predation.ts:366-438`) computes a triangular seasonal band
  `0.2 + 0.8 * max(0, 1 - |day - peakDay| / spreadDays)`, multiplies by a seeded
  draw in `[0.7, 1.3]`, combines control efficacy multiplicatively, adds
  guardian reduction, carcass attractant and bedding hygiene, and caps at 0.2.
- One band authority, `predationRiskBand` (`predation.ts:440-457`), is shared by
  the tool and observation.
- `predationProtectionEffect` (`predation.ts:481-540`) measures the before/after
  risk of installed protection instead of restating the formula.

## What is broken or missing

1. **The risk draw depends on the phase.** `rngPhaseCoordinate(clock.yearIndex,
   clock.phase, 'predation', ...)` (`predation.ts:384-390`) means the observation
   (morning/afternoon) draws a different pressure than the Night pass
   (`advancePredationNight` calls `predationRisk(seed, herd, clock, state)` at
   `925`). The displayed band can be up to about 2x off the probability actually
   drawn that night. Severity: Medium.
2. **The seasonal band is crop-year-day based without a season label.** The
   peak day is a raw day-of-year; nothing maps it to a month or names the
  approach/departure, so an agent must know the calendar convention.
3. **`predationRisk` caps the probability at 0.2**, but the band and the Night
   draw share the cap silently; a heavily exposed herd cannot distinguish
   "capped" from "moderate".
4. **Duplicate controls stack:** repeated installs of the same `controlId` are
   accepted and combine as `1 - (1 - e)^n` (`predation.ts:406-413`), with no
   removal path (stage 4).

## Fixes

- Drop `clock.phase` from the risk draw coordinate (or synthesize a Night clock
  for the view) so the read and the draw agree.
- Publish a season label and month for the peak window.
- Report when the probability is capped.
- Reject a duplicate control id with `ALREADY_INSTALLED`.
