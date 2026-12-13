# Stage 2 - Storage: are stored hay lots real state a sale can debit?

## Intended

`FORAGE_STORAGE` lots should be real state, and selling should debit them.

## Source

- `FORAGE_STORAGE` (`forage-constants.ts:7-12`) publishes barn/field/bag/bunker with monthly loss bands and per-kg costs; `FORAGE_STORAGE_CAPACITY_KG` (`:22-30`) is the intake gate.
- Readers/writers: `forage.ts:704` (Night spoilage by storage profile), `:939-1017` (bale intake capacity and overflow to the next storage), `crop-quality.ts:1336` (storage resolution).
- The actual mass lives in `state.inventory` lots linked by `ForageLotRecord.inventoryLotId`; `sell_forage` (`tools/registry/markets.ts:688-880`) finds the inventory lot and settles through `sellSpotLot`, which consumes it.
- `advanceForageNight` (`forage.ts:680+`) reconciles `trackedKg = min(lot.quantityKg, held.quantity)` each night and applies spoilage/combustion to that.

## Assessment

Works: the inventory lot is the authoritative mass, and the sale debits it. One wrinkle (F2, low): `sell_forage` does not update the `ForageState` lot record synchronously, so `quantityKg`/`depleted`/combustion risk stay stale until the next Night reconciliation. Fix: reconcile the forage lot when an inventory lot is sold (or derive `quantityKg` read-only from the held lot).

Runtime: not re-probed.
