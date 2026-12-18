# Stage 3 — Strain and mitigation

Question: does repetitive work beyond six hours add strain hazard, PPE clamp the rate, and certified operators halve it?

## What works

- **source-verified** `ERGONOMIC_HOURS_THRESHOLD` is 6 and `ergonomicInjuryRate`
  (`src/farmbench/engine/safety-system.ts:24–39`) charges
  `max(0, hours − 6) × 0.00008 × (1 + fatigue/100) × mitigation`, capped at 0.002, with PPE
  clamped to `[0.2, 1]`.
- **source-verified** `certifiedRateMultiplier(certified)` returns **0.5**
  (`src/farmbench/engine/safety.ts:7–9`), and `applyCertifiedDiscount` is the single writer used
  by `safetyIncidentRate`/`safetyHazardRate`.
- **source-verified** PPE is a real persisted stock, not a caller flag: `ppeHazardFactor`
  (`src/farmbench/engine/labour-compliance.ts:185–205`) allocates units over employed headcount,
  and `buyPPE` is the only writer.
- **source-verified** `workerStrainExposure` reads the worker's shift hours, fatigue, PPE and
  certification from state and returns heat factor plus strain rate.

## Gaps

- **source-verified** inside `ergonomicInjuryRate` the certification mitigation is **0.75**, not
  the 0.5 that `certifiedRateMultiplier` publishes for the incident rate
  (`safety-system.ts:32–34`). Two certified discounts exist for the same certificate (carried F2;
  the prompt's caveat is confirmed).
- **source-verified** `isSafetyCertified` (`safety.ts:40–42`) returns true when the worker holds
  *any* of the four certificates, so a CDL-only hand receives the 0.5 incident and 0.75 ergonomic
  discounts on unrelated spray/heat work.
- **source-verified** `workerStrainExposure` previews strain from `worker.shiftHours ?? 8`
  (`safety-system.ts:61`), while the Night roll uses `approxDayHours` from the day's capped or
  accrued hours (`labor-system.ts:808–815`); the preview and the settled hazard can differ.
- **source-verified** the strain rate has no heat term, and the slope `0.00008`, cap `0.002` and
  certified literal `0.75` are inline numbers with no named constant or calibration citation.

## Fix

- `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate`: call
  `certifiedRateMultiplier(certified)` instead of the literal `0.75`, so one certification
  authority serves both the ergonomic and incident rates.
- `src/farmbench/engine/safety.ts#isSafetyCertified`: make the discount task-specific (e.g. pass
  the required certification for the operation) or document that any certificate is a generic
  safety credential.
- `src/farmbench/engine/safety-system.ts#workerStrainExposure`: accept the day's booked hours
  (the same `approxDayHours` the Night roll uses) rather than `shiftHours`.
- Name the ergonomic slope and cap as exported constants and cite their calibration source.
