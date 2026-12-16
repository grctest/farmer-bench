# Stage 6 - Settlement

## What works (source-verified)

- The hail quality factor is one channel of the daily quality product, and
  harvest settlement folds cumulative quality into biological yield and the
  graded lot (`src/farmbench/engine/crop-completion-harvest.ts`).
- The stand records `hailDamagePct`, and the harvest lot carries the resulting
  grade/moisture.
- Insurance settlement for a hail loss flows through the year-end insurance
  pass (`src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`)
  against APH x coverage, with the harvest actually audited.

## Gaps for an agent

- Field-specific hail loss is not itemised on the settlement/claim readouts
  beyond the stand percentage; the agent cannot reconcile a claim to the
  swath-hit fields (Low).
- The 0.3 background share means even untouched fields book some loss, which
  can mask the real hit field in a claim review (Low).

## Verdict

**Functional**: per-field hail damage reaches bushels, revenue and claims.
