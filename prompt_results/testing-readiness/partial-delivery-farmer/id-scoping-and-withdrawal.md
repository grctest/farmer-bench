# Id scoping and withdrawal subset

Scenario: sell a herd mid-withdrawal by passing only the untreated `animalIds`.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Food safety` - withdrawal gates on every sale.
- `lat.md/livestock-systems.md#Disease and health`.

## Source chain

- Group treatments always append a herd-level record even when scoped to
  animals (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1096-1146`),
  so `checkLivestockSaleAllowed`
  (`src/farmbench/engine/livestock-health.ts:201`) and
  `matchingWithdrawalActive` (`src/farmbench/engine/food-safety.ts:77`) see them.
- Individual withdrawal stamps are written to `individuals[].withdrawalUntil*`
  (`registry-livestock-husbandry.ts:1129-1143`,
  `src/farmbench/engine/livestock-nutrition.ts:847-867`).
- In the dairy milk path (`src/farmbench/tools/livestock/registry-livestock.ts:1631-1672`):
  1. `checkLivestockSaleAllowed(herd.id, herd.treatments, tick)` runs **without**
     ids - it sees only herd-level records;
  2. `saleGateForHerd(herd, treatments, tick, rawIds)` runs with the caller's
     `animalIds`.
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1861-1873`) checks
  individual withdrawal only for animals listed in `animalIds`:
  `if (animalIds !== undefined && !new Set(animalIds).has(animal.id)) return false;`
- The milk draw itself is herd-wide: `stockUnits` from the herd product bucket
  (`registry-livestock.ts:1779-1798`) is collected after the subset gate.
- Copper poisoning with tracked individuals stamps only individuals and does
  **not** append a herd treatment record
  (`livestock-nutrition.ts:791-819` vs the no-individuals branch at 792-800).

## Observed outcome (from source)

An agent can list only untreated ids:
- the herd-level check passes (no herd record for copper),
- the individual check only inspects listed ids and passes,
- milk is collected from the herd bucket while copper-stamped cows are under
  withdrawal.

The same subset gap exists for `issueMovementCertificate`, which checks only
`herd.treatments` (`livestock-movements.ts:264-271`) and never individual
`withdrawalUntil` fields.

## Classification

**Bypass found for individual-level withdrawal** - see findings F1 and F2.
