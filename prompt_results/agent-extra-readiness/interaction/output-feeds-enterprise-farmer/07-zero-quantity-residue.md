# Stage 7 — Zero-quantity residue

**Status: WORKS.** Processing leaves no unsellable zero-quantity lot.
*Evidence: source-verified.*

`consumeInventoryQuantity` filters the lot out when `take >= lot.quantity`
(`storage-logistics.ts:499-501`) rather than writing a zero-quantity row.
`processHarvestLot` rejects zero raw quantity before minting (`postharvest.ts:413-415`)
and mints a positive `*-GRADED` lot. `value-added-processing.ts:590` rejects a
zero-quantity source before any batch is written. *source-verified.*

No phantom lot inflates inventory or blocks sales. No defect at this stage.
