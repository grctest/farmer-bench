# Stage 2 — Value-added processing

**Status: WORKS.** One input lot yields one settled output and cannot be reprocessed.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (578) rejects a
non-positive source (590), then applies an **unconditional** duplicate guard
(592-597): `(valueAdded?.batches ?? []).some(batch => batch.sourceLotId === source.id)`
→ `DUPLICATE_BATCH`. It consumes the source via `consumeInventoryQuantity` (live chain
`tools/registry/value-added-processing.ts:54` → `processValueAddedBatch:578` →
`consumeInventoryQuantity`), charges labour/energy and mints one `VAL-LOT-*`
(701-706). *source-verified.*
Seed-1 engine probe with one persisted batch keyed to source `RAW-1`: a second
`processValueAddedBatch` call returned `{ok:false, code:'DUPLICATE_BATCH'}`.
*runtime-probed.*

The headline stale finding (guard only when output still had quantity, allowing re-mint
after a full sale) is **now fixed**. Doc caveat: `lat.md/crop-operations.md#Value-added
processing` still says "still-live source lot", which understates the stricter code.
