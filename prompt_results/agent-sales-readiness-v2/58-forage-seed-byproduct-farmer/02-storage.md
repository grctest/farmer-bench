# Storage

## Scope

`FORAGE_STORAGE`: are stored hay lots real state that a sale can debit?

## What works (runtime-probed, seed 1)

- `FORAGE_STORAGE` is defined in `src/farmbench/engine/forage-constants.ts`
  (barn 0.5%/mo, field 4%, bag 1.5%, bunker 2.5%) and re-exported from
  `src/farmbench/engine/forage.ts`.
- `FORAGE_STORAGE_CAPACITY_KG` (60k/25k/35k/80k) gates `baleForage`
  (`src/farmbench/engine/forage.ts`) with `STORAGE_FULL` and a suggested
  alternative storage id.
- Storage occupancy is derived from the provenance lots (`forageStorageStatus`
  reads `forageFor(state).lots`), and the `manage_storage` tool builds the same
  `forageStorage` view (`src/farmbench/tools/registry/storage.ts`).
- **A sale debits both rows.** After `sell_forage` of 100 kg from a 1000 kg hay
  lot on seed 1, the inventory lot `quantity` went 1000 → 900 **and** the
  provenance `FORAGE-LOT-A-HAY.quantityKg` went 1000 → 900
  (`sellSpotLot` in `src/farmbench/engine/markets.ts` synchronizes the forage
  lot after sale). The provenance record is real state, not a notice.

## Broken / missing

1. **`sell_bulk_lot` does not debit the provenance lot.** Probe seed 1:
   `sell_bulk_lot {inventoryLotId: A-HAY, qty: 100}` sold 100 kg for 1800¢ and
   left `FORAGE-LOT-A-HAY.quantityKg: 1000` (provenance not synced). Storage
   occupancy (`forageStorageStatus`) therefore keeps counting 1000 kg after a
   bulk sale, and the storage cap / `sell_forage` guard see a phantom lot.
   Fix: route `sellBulkLot` (`src/farmbench/tools/registry/manure.ts`) through
   `sellSpotLot` or call the same forage-lot synchronization that `sellSpotLot`
   performs (`src/farmbench/engine/markets.ts` around the `forage.lots.map(...)`
   block).
2. **`sell_bulk_lot` bypasses the FORAGE_STORAGE quality/spoilage/RFV path.**
   It pays flat catalog 18¢/kg regardless of stored `valueCents`, storage loss
   or RFV (see [04-forage-sale.md](04-forage-sale.md) and
   [findings-and-fixes.md](findings-and-fixes.md) F-1).
3. `observation.forage` is not top-level — storage bands are only reachable under
   `observation.v6.forage.storageBands` (see [01-orientation.md](01-orientation.md)).

