# Stage 6 — No-double-mint

Persona step: confirm the processed output cannot be sold again as the original lot and the source cannot be reprocessed.

## Source-verified

- Output lot ids are distinct (`processed_<kind>` for value-added at `value-added-processing.ts:757-758`; `<lot>-GRADED…` for postharvest at `postharvest.ts:475-481`), and each carries `processedFromLotId`/lineage metadata. There is no id collision with the raw lot.
- Sale paths resolve by lot id: `sell_direct`/`sell_product` accept `processed_*` lots and price from the register (`lat.md/crop-operations.md#Value-added processing`); `market-sale-paths.ts#settledLotPriceCents` quotes the lot's settled value, and a zero quote yields zero cash. The raw lot id is consumed/removed, so it cannot be sold twice.
- **The defect**: `value-added-processing.ts#processValueAddedBatch:592-603` defines `duplicate` as "some batch with this `sourceLotId` whose output lot still has `quantity > 0`". The inline comment states: "if the first output has been fully sold the raw remainder may be processed again." A partial batch (capacity-capped at lines 649–660) leaves raw quantity behind; after the first output is sold, a second `processValueAddedBatch` call on the same source creates a new `VAL-LOT-…` and re-posts labour/energy cost. That is two mints from one lineage.

## Runtime probe (seed 1)

No processing line exists at seed 1, so a successful double-mint sequence was not executed. Reachability was probed (`process_value_added_batch` → `UNKNOWN_ID`), and the defect is **source-verified** by the guard body and its own comment.

## What works / what is broken

- **Works**: raw lot ids are removed on full consumption; processed ids are distinct and sale-gated by resolved lot id; graded lots get collision-checked ids.
- **Broken**: lineage-level single-mint is not enforced for partial value-added batches.
- **Fix**: change `duplicate` to `(valueAdded?.batches ?? []).some(batch => batch.sourceLotId === source.id)` — unconditional on output survival — or add a `sourceLotConsumed` seam keyed by source lot id that survives output sales. Preserve the ability to split a raw lot intentionally by requiring an explicit `split: true` input with a distinct lineage id.
