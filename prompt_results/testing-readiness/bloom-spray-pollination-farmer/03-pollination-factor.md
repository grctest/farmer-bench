# Pollination factor from real hives

Covers `lat.md/crops.md#Planting timing and weather losses` (committed-artifact) against
source (source-verified).

## Formula

`pollinationFactor` (`src/farmbench/engine/bees.ts:700`) takes `cropId`, `effectiveHives`,
`acres` and `forageWeather`:

- non-pollinated crops return 1;
- `coverage = min(1, effectiveHives / (acres × requiredHivesPerAcre))`;
- the factor is `1 + 0.15 × sensitivity × (2 × coverage × forage − 1)`, clamped to the
  sensitivity band.

It never reads a contract flag. `effectiveHives` comes from the apiary state (live colonies,
placement and weather), and the shared `canonicalPollinationFactor`
(`src/farmbench/engine/agronomy-field-weather.ts`) is called by both flowering-stage tick and
harvest completion, so a hive yields identical realised service at either gate.

## Observed outcome

Signing a contract without delivering colonies does not raise the crop's pollination factor.
A phantom hive cannot earn the yield effect.
