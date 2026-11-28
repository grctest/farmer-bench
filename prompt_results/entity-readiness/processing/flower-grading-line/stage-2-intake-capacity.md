# Stage 2 — Intake and capacity

Verifies only fresh flower bunches are accepted, within capacity, with stored lineage.

| Claim | Evidence | Class |
|---|---|---|
| Wrong crop rejected | `engine/postharvest.ts#processHarvestLot:417-420` returns `NON_ORNAMENTAL_LOT` unless `isFlowerLot(lot) && unit === FLOWER_SALE_UNIT` | source-verified |
| Capacity bounded | `capacityKgPerDay: 300` (`:85`), `remaining` counter (`:434-439`), `CAPACITY_EXCEEDED` | source-verified |
| Source lot and quality recorded | `processedFromLotId`/source value (`valuePerKg`, `:461`), flower quality snapshot carried (`:494-499`) | source-verified |
| Caller cannot forge grade/quality/quantity | tool passes only `lotId`/`lineId` (`crop-animal-expansion.ts:104-111`) | source-verified |
| Partial intake leaves raw lot alive | `rawLot` remainder with reduced quantity/value (`:506-519`) | source-verified |

**Trace:** `process_harvest_lot` → `processHarvestLot` → `lotQuantityKg` (flower bunches→kg) → capacity → graded lot + remainder → `postLedgerEntry`.
**Verdict:** PASS.
