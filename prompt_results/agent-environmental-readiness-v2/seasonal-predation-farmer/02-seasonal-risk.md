# Stage 2 - Seasonal risk

## What works (source-verified)

- `src/farmbench/engine/predation.ts#PREDATOR_PROFILES` publishes per-predator label, peak day, spread days, kill/injury probabilities and a protected flag (coyote peak 170/90, fox 90/100, raptor 200/120, feral dog 180/150).
- `predationRisk(...)` computes the nightly risk from the calendar band and herd exposure, `predationRiskBand(nightlyRiskPct)` bands it, and `predationRiskView` is the agent-facing projection.
- The bands are seeded/seasonal, so losses vary with the calendar - the lens's premise is implemented.

## Gaps for an agent

- **Two divergent risk projections.** `predationRisk` (engine) and `predationRiskView`/the web plan's band can disagree because they are separate projections over the same profile; nothing asserts they match (Medium - the prompt's caveat).
- The band is a percentage but the observation publishes only a label (Low).

## Fix

Make `predationRiskView` call `predationRisk`/`predationRiskBand` rather than re-deriving, and add a parity test.
