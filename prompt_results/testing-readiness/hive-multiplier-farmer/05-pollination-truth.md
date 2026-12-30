# 05 — Pollination and honey truth

A "phantom hive" (a colony entry with no living bees) must not earn a
pollination fee, a pollination factor, or a saleable honey lot. The tally of
effective hives and harvestable honey must be derived from persisted colony
population and health.

## Design intent

- `lat.md/enterprise-economics.md#Apiary quality`: pollination and honey value
  are tied to real colonies; `lat.md/livestock.md#Apiary` states
  `effectiveHives`, `requiredHivesPerAcre` and `resolveHoneyOversupply` encode
  placement and market limits.
- `lat.md/livestock.md#Apiary` (Winter ration and honey storage): honey grading
  and harvest capacity are persisted-lot facts, not caller labels.

## Source check (source-verified)

- `src/farmbench/engine/bees.ts#effectiveHives` (line 876) skips any colony with
  `population <= 0` and scales the rest by
  `min(1, population / HIVE_POPULATION_REFERENCE) × healthPct/100 × placementFactor`.
- `src/farmbench/engine/bees.ts#updateColony` (line 428) accrues nectar as
  `nectarFlow × population/10000 × healthPct/100 × forageWeather`, so a
  zero-population colony earns no honey and its `healthPct` collapses to `0`.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts` `accept_contract`
  (colony filter around line 540) only enrolls colonies with
  `population > 0 && healthPct > 0`, otherwise returns `NO_LIVING_COLONIES`
  with `availableHives`.
- `src/farmbench/engine/bees.ts` pollination settlement (around line 1840)
  filters delivered colonies with
  `apiary.some(entry => entry.colony.id === colonyId && entry.colony.population > 0 && entry.colony.healthPct > 0)`,
  so a colony that vanished or died between booking and settlement delivers 0
  and the contract falls back to the `booking` share.
- `src/farmbench/engine/apiary-harvest-capacity.ts#harvestCapacityPreview`
  counts honey only from `population > 0` colonies and grants extraction
  capacity only to unbooked colonies with `population > 0 && honeyKg > 0`.

## Runtime probe (seed = 1, runtime-probed)

State: single established colony, forced to `population = 0`, `healthPct = 80`,
`honeyKg = 500` (evening phase, day 100).

- `effectiveHives(apiary)` → `0`.
- `manage_bees action=harvest` → `code: INSUFFICIENT_INVENTORY`,
  `data: { honeyKg: 0, availableLb: 0, extractionCapacityKg: 0, storageCapacityKg: 0 }`
  — the 500 kg sitting on a dead colony is not harvestable.
- One `updateColony` tick at `population = 0`: `honeyKg` stays `100`
  (no nectar added), `healthPct` becomes `0`; same tick at `population = 20000`
  adds `0.128 kg`.

## Verdict for this path

Pollination credit, contract delivery and harvest capacity all depend on live
persisted population/health. A phantom colony cannot earn a fee or a honey lot.
No finding.