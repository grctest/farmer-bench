# Stage 3 — Strain and mitigation

Question: does repetitive work beyond six hours add strain hazard, PPE clamp the rate, and certified operators halve it?

## What works

- **source-verified** `ERGONOMIC_HOURS_THRESHOLD` is 6 and `ergonomicInjuryRate` charges
  `max(0, hours − 6) × 0.00008 × (1 + fatigue/100) × mitigation`, capped at 0.002, with PPE
  clamped to `[0.2, 1]`.
- **source-verified** `certifiedRateMultiplier(certified)` returns **0.5** for a certified
  operator, and `applyCertifiedDiscount` is the single writer used by
  `safetyIncidentRate`/`safetyHazardRate`.
- **source-verified** `workerStrainExposure` reads the worker's shift hours, fatigue, PPE and
  certification from state and returns heat factor plus strain rate.

## Gaps

- **source-verified** inside `ergonomicInjuryRate` the certification mitigation is **0.75**,
  not the 0.5 that `certifiedRateMultiplier` publishes for the incident rate. Two different
  certified discounts exist for the same worker and the same certification (the prompt's
  "[Medium] certified ergonomic mitigation is 0.75, not 0.5").

## Fix

- `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate`: use
  `certifiedRateMultiplier(certified)` instead of the literal `0.75`, so one certification
  discount authority serves both the ergonomic and incident rates.
