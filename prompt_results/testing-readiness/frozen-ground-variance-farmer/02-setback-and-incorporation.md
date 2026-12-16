# Setback and incorporation gates

Covers `lat.md/environmental-systems.md#Manure application` (committed-artifact) against
source (source-verified).

## Setbacks

`manureSetbackCheck` (`src/farmbench/engine/manure-application.ts:646`) validates distances,
derives the required water/well/house setbacks from `manureSetbackMetres`, and returns an
efficacy factor plus the breached boundaries. The tool passes field truth
(`distanceToWaterM`, `permanentVegetatedBufferFt`, stamped
`incorporatedWithin24hSameDate`) rather than caller arguments; caller keys are echoed in
`ignoredArgs`.

## Incorporation timing

`manureIncorporationTiming` (`manure-application.ts:717`) returns full efficacy for
non-surface methods. For surface broadcast:

- an unreported incorporation time is treated as the past-four-days band (not as timely);
- the efficacy factor steps down with delay, matching the published volatilization bands
  (0.05 immediate, 0.225 at 1–4 days, 0.4 surface).

## Consequence

In `apply_manure`, a setback breach multiplies efficacy by the returned factor and records
a violation; delayed incorporation does the same (`manure.ts:592-605`). A breach is
committable but costly: the application posts, the nutrient credit drops, and the record is
visible to the inspection lottery. There is no hard refusal for a setback breach, by design
("free will with fines").
