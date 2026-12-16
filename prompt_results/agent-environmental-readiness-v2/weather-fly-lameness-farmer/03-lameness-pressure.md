# Stage 3 - Lameness pressure

## What works (source-verified)

- `lamenessScoreForHerd(herd, clockOrdinal, {wet, densityRatio})` combines hoof-check/footbath age, wet weather (`precipMm > 3`) and stocking density into a 0-3 score; at `LAMENESS_CULL_SCORE` the herd takes a health penalty and a notice telling the agent a paid footbath resets the stamp for `FOOTBATH_INTERVAL_DAYS`.
- Wet-month footbath pressure is also priced inside `programmePenalties` for herds that have a programme (days since footbath > interval).
- `checkBarnHygiene` (predation.ts) is a paid action that records bedding and clean care tasks and resets `beddingConditionPct` to 95 with a seeded pest count.

## Gaps for an agent

- **The lameness leg is skipped whenever any parasite programme exists.**
  `if (programme === undefined && ruminantSpecies(...))` (husbandry line 537) - so a footbath-only programme turns off the per-herd lameness score entirely, and because `programmeActive` is false for footbath-only, the programme leg's own penalties are also off (High, the prompt's caveat).
- Barn hygiene resets bedding and a pest count, but the fly/lameness penalties do not read `pestCount` or `lastHygieneDay` directly (the hygiene effect is indirect through bedding), so the paid action's benefit on flies is not provable (Medium).

## Verdict

**Functional for herds with no programme**, suppressed for footbath-only herds.
