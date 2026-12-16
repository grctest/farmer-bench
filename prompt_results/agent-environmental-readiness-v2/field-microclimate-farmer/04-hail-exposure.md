# Stage 4 - Hail exposure

## What works (source-verified)

- `src/farmbench/engine/agronomy.ts` passes `microclimate.hailRiskMultiplier`
  into `hailDamageForField` (lines 1794-1798), which multiplies regional x swath
  x risk and clamps to 0..1. Two fields under the same swath therefore differ by
  their profile.
- The multiplier is part of the resolved profile and validated (non-negative,
  clamped in `hailDamageForField`).
- Hail damage reaches quality, kill gates and harvest (see the hail-swath audit).

## Gaps for an agent

- The risk multiplier is applied but the resulting per-field intensity is not
  projected before the event; the agent cannot shelter or prioritise scouting
  based on it (Low).
- The multiplier is caller-writable through `setFieldMicroclimate` at no cost
  (a gameability note shared with the hail audit M2).

## Verdict

**Functional**: the same swath damages different fields differently.
