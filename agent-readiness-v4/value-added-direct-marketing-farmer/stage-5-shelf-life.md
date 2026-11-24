# Stage 5 — Shelf life (v4)

**Works.** `advanceProcessingNight` runs on owner-only farms via `src/farmbench/engine/labor-system.ts:51,545` (and the hired-labour path), applying `SHELF_LIFE_SPOILAGE_SHARE = 0.6` expiry/haircut (`src/farmbench/engine/value-added-processing.ts:492-532`). `sell_product` rejects spoiled batches with `EXPIRED_PRODUCT` (`src/farmbench/tools/registry/markets.ts:124-127`), and `sell_direct` mirrors it (`market-channels.ts:322-337`). F-03 remains FIXED.

**Fixed since v3.** With a 365-day horizon and integer-quantity lots (F-13), a finished batch can now actually be produced and sold before decay instead of crashing the dispatcher at phase close. No new runtime probe was run; verification is source-based.
