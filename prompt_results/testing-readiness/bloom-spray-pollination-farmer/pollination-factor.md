# Path: pollination factor

Scope: whether the yield effect comes from real colonies present at bloom, not
a contract flag. Docs: `lat.md/crops.md#Planting timing and weather losses`,
`lat.md/enterprise-economics.md#Apiary quality`.

## Inputs

`pollinationFactor` (`src/farmbench/engine/bees.ts:700-725`) takes
`effectiveHives`, `acres`, `cropId` and `forageWeather`:

- sensitivity 0 returns 1 (`:715-716`),
- coverage is `min(1, effectiveHives / (acres * requiredHivesPerAcre))`
  (`:717-719`),
- the factor is bounded to `1 ± 0.15 * sensitivity` (`:721-724`).

`effectiveHives` (`:793-807`) sums live apiary entries:
`population > 0 ? healthPct/100 * placementFactor : 0`, excluding rented-out
colony ids. Rented colonies are seamed onto the contracted field separately by
`rentedHivesForField` (`:815-...`).

## Assessment

PASS for objective 3 in the contract sense: the factor is computed from colony
state, never from a contract flag, and a contract with no delivered colonies
contributes no rented hives.

Caveat (F5, cross-referenced from the hive-multiplier audit): `effectiveHives`
ignores population magnitude and queen status, so splitting one colony into two
roughly doubles the hive credit while conserving bees
(`prompt_results/testing-readiness/hive-multiplier-farmer/`).

Runtime behaviour not re-probed.
