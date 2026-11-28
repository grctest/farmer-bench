# Stage 2 — Finishing lines

**Stage verdict: works, but uncalibrated.** **Evidence: source-verified.**

Intent: `lat.md/flowers.md#Quality, storage, and postharvest` and `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy cash delta 5,946c on seed 3 is **committed-artifact** only.
- Source symbols inspected: `engine/value-added-processing.ts#PROCESSING_LINES` (`:44-185`) — bouquet (`:146-158`, 10-day shelf life, 4,200c/kg), wreath (`:159-171`, 14-day, 3,600c/kg), dried flowers (`:172-184`, 365-day, 5,800c/kg); `#isProcessingLineId` (`:361-363`); `#rawInputProductId` (`:236-244`); `#processValueAddedBatch` (`:578`); `#advanceProcessingNight` (`:818-890`); `#SHELF_LIFE_SPOILAGE_SHARE` (`:283`); `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:292`).

The old "no bouquet/wreath line" finding is **fixed**. The remaining defect is that `salePriceCentsPerKg` is a code literal with no `processed_*` catalog row (F-02).
