# Path: pollination truth

Scope: whether a hive that is not a real, productive colony can earn pollination
credit or a honey lot. Docs:
`lat.md/enterprise-economics.md#Apiary quality`,
`lat.md/livestock.md#Apiary`.

## Hive credit

`effectiveHives` (`src/farmbench/engine/bees.ts:793-807`) sums, per colony,
`(population > 0 ? healthPct/100 * placementFactor : 0)`. The population
magnitude is discarded beyond a `> 0` test, and queen status is not consulted.
`pollinationFactor` (`:700-725`) then converts that hive total into at most a
±15%-of-sensitivity crop effect (`:719-724`).

Because a split halves the source population but leaves health and placement
unchanged, one colony becomes two entries with the same combined health weight
- `effectiveHives` roughly doubles while the bee population is conserved. A
queenless daughter also contributes at full health weight.

## Honey

Harvest capacity and honey lots read per-colony honey (`honeyKg`), which the
split divides between parent and daughter (parent `honeyKg - daughterHoneyKg`,
daughter `honeyKg / 2`,
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1126-1133`).
No honey mass is minted by the split.

## Contracts

Pollination contracts name colony ids; `assertApiaryContracts`
(`src/farmbench/engine/state/invariants-livestock.ts:553`) requires accepted
contracts to name live colonies, and winter loss cancels affected contracts
with a deposit reversal (`lat.md/livestock.md#Apiary`). A colony removed from
the apiary therefore cannot keep earning a contract fee.

## Assessment

Objective 5 is only partly satisfied. A truly phantom (removed) hive earns
nothing, but `effectiveHives` gives a half-population, queenless daughter the
same weight as a full colony, so splitting multiplies pollination credit
without multiplying bees. See `findings-and-fixes.md` F3.

Runtime behaviour not re-probed.
