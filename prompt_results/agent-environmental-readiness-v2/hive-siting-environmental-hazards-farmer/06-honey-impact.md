# Stage 6 — Honey impact

Question: do lethal siting hazards reduce colony strength, honey gain and saleable honey?

## What works

- **source-verified** in `src/farmbench/engine/bees.ts#createApiarySystem` the siting hazard
  multiplies forage weather: `forageWeather: forageWeather * (1 - sitingHazard)`, which feeds
  `updateColony`'s nectar/honey gain. A stock-route or water-point site at close range
  therefore earns up to a 25%/20% forage cut, and a sprayer-adjacent site 15%.
- **source-verified** the same tick subtracts `colonyHealthPerDay / 4` health points and can
  accumulate herd-health pressure; a lower health also lowers honey grade through
  `honeyGradeFromHiveState` (health penalty below 70) and reduces winter survival via
  `deriveWinterRisk`.
- **source-verified** honey is a real inventory lot: `harvestApiaryHoney` is evening-only,
  excludes colonies rented to pollination, and `honeyTradeBlocked` gates every honey outlet;
  `apiaryExtractionLabour` prices extraction from the worker roster or owner rate.

## What is broken or missing

- The forage cut is applied to `forageWeather`, but the siting `hazardFactor` is not applied
  to the harvested honey lot's grade directly; the loss is indirect (health + forage). That is
  physically plausible but makes attribution hard for an agent: no observation field reports
  "honey lost to siting".
- **source-verified** `get_apiary_quality` publishes `sitingHazardFactor` from the persisted
  entry, but the entry only carries it if a previous tick wrote it; a fresh placement has
  `null`.

## Fix

- Accumulate a per-colony `sitingHoneyLossKg` counter in `createApiarySystem` and publish it
  in the `get_apiary_quality` projection, so the agent can attribute the loss.
- `src/farmbench/engine/bees.ts#updateColony`: apply the siting hazard to the colony health
  recovery branch as well (currently only the loss branch is priced), keeping the effect
  symmetric.
