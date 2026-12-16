# Stage 6 - Capacity and buffer

## What works (source-verified)

- Protection capacity is bounded and visible: four arms per night, one guard per
  field, survival capped at 0.85, one fixed cost.
- The structural buffer is real: `src/farmbench/engine/protected-cultivation.ts#frostBufferC`
  raises the nightly frost-kill minimum for a protected field, and the buffer is
  added to the kill-gate `protectedBufferC` at agronomy. Protected structures
  also post nightly energy (`advanceProtectedNight`).
- The guard predicate is shared (`frostGuardActiveOn`), so re-resolving an arm
  cannot overwrite a stronger live guard.

## Gaps for an agent

- The buffer's cap is engine-owned and not published in the field readout; the
  agent sees the structure but not how many degrees it buys (Low).
- Protection is not toned to the forecast: `frostProtectionOutcome` pays the
  same 18,000 cents and gives the same lift whether it is -1 C or -8 C (the
  hardiness eligibility is the only bound), so an agent cannot see that a
  marginal night is cheap to protect and a severe one is hopeless (Medium).

## Fix

Publish `frostBufferC` and the guard's marginal survival per forecast degree in
the water-ops status, and scale the outcome (or refuse) by forecast severity
relative to hardiness.

## Verdict

**Functional**: both capacity and buffer are bounded and effective.
