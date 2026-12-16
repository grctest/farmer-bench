# Stage 5 — Bunch versus pound inventory

**Verdict: fully functional.** Flower lots are integer bunches, sunflower lots are weight/bushel, and the shared consumers respect the unit.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field` and inventory reads | source-verified |
| Reachable | pass | harvest of each block | source-verified |
| Executed | pass | `harvestedYield` (`yield.ts`) for both; `harvestToInventory`; flower branch mints `bunch` lots |
| Effective | pass | `consumeInventoryQuantity` (`storage-logistics.ts`) and `isRootWeightUnit` reject non-root units; `rawLotQuantityKg` (`value-added-processing.ts`) only converts real mass lots; `processHarvestLot` keeps flower lots in bunches |
| Observable | pass | lot unit and quantity in inventory reads |
| Settled/durable | pass | units persisted per lot; no fallback from `bunch` to `bu` |

## Trace

- Engine: `harvestedYield` (`yield.ts`), `harvestToInventory` (`harvest.ts`), `consumeInventoryQuantity` (`storage-logistics.ts`), `isRootWeightUnit`, `rawLotQuantityKg` (`value-added-processing.ts`), `processHarvestLot` (`postharvest.ts`), `lotQuantityKg`.
- Persisted state: `inventory[].{productId, quantity, unit}`.
- Observation: inventory read.
- Ledger/NAV: lot value in cents.

## Notes

The mass paths are guarded rather than reinterpreting bunches: `flowerBunchesToPounds` is the only explicit conversion, and `flowerLotMassPathRefusal` rejects a bunch lot from mass-based paths with `FLOWER_BUNCH_ONLY`. No unit-conversion leak was observed in source.
