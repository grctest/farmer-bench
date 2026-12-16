# Stage 2 - Storage

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` (7), `#FORAGE_STORAGE_CAPACITY_KG` (17), `src/farmbench/engine/forage.ts` storage reads (`:140`, `:797`, `:1032`), `src/farmbench/tools/registry/markets.ts#sell_forage` (690).

## What works

- Stored hay/silage lots are ordinary inventory entries with `storageId`, quantity in kg and a value; `FORAGE_STORAGE` supplies per-storage monthly loss (0.5% under roof, 4% field stack, 1.5% wrapped bag) and `FORAGE_STORAGE_CAPACITY_KG` the barn/field/bag/bunker capacity, so a full barn refuses a bale.
- `sell_forage` selects the lot by id or product, requires the lot product and quantity to match, and `sellSpotLot` debits the sold quantity from inventory and syncs the provenance lot/storage occupancy.
- Night spoilage (`advanceForageNight`) applies the storage loss to stored lots, so a sale debits a lot that has been aged.

## What is broken

No defect: storage state is real and is what the sale debits.

## Fix

None.
