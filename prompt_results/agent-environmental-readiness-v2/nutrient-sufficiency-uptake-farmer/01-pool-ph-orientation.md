# Stage 1 - Pool and pH orientation

## What works (source-verified)

- `get_field_status` and `get_nutrient_status`
  (`src/farmbench/tools/registry/observability.ts`) publish N/P/K pools, pH,
  organic matter, sufficiency and pH quality, and the prompt's note records
  that the uptake profile with `phQuality` is now published (resolved H-1/M-2).
- Soil tests add measured values after a seeded business-day turnaround
  (`src/farmbench/engine/soil-test.ts#soilTestResultAvailable`) and can credit
  nitrate once (`#settleSoilTestNitrateCredits`).
- `src/farmbench/engine/soil.ts#nutrientSufficiency(actual, potential)` is the
  published ratio authority (`min(1, actual/potential)`, 1 when demand is 0) and
  `#phQualityFactor` the pH curve (1 inside the optimal band, floored at 0.7).

## Gaps for an agent

- The readout gives current pools but not the per-tick uptake demand that will
  draw them down, so the agent cannot see "days of sufficiency left" (Low).
- pH is shown, but the lime response (how much pH moves per ton) is in the
  booking tools rather than the orientation card (Low).

## Verdict

**Exposed and functional**: the agent can see the state it needs before applying.
