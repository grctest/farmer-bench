# Stage 5 — Bunch versus pound inventory — mixed flower + oilseed farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | flower unit | `engine/flower-contract.ts#FLOWER_SALE_UNIT='bunch'`, `flowerBunchesToPounds` | bunches stay count-denominated; lb used only for nutrients/residue | source-verified |
| Effective | oilseed unit | `engine/yield.ts#harvestedYield`, `engine/storage-logistics.ts#isRootWeightUnit` | sunflower harvested by weight; integer quantity guards | source-verified |
| Settled | consumption | `engine/storage-logistics.ts#consumeInventoryQuantity`, `engine/value-added-processing.ts#rawLotQuantityKg` | single consumption; kg conversion for processing only | source-verified |
| Reachable | bushel fallback | `engine/crop-completion.ts` harvestLog `bushels: 0` for flowers | no `bu` conversion of a bunch lot | source-verified |

## Trace

- **Exposed / reachable:** no caller-supplied unit upgrades a bunch to a grain unit.
- **Executed / effective:** units derive from crop id and handling class; integer quantity guards shared.
- **Settled / durable:** inventory rows stay distinct by unit.
- **Repeatable:** no runtime replay.

## Gaps

- MX-05 (Low): lot ids share a namespace, though unit separation holds.

## Verdict rationale

Unit separation is solid in source; only the cosmetic lot-id namespace gap remains.
