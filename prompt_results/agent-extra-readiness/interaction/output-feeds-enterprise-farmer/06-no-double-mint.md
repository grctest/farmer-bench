# Stage 6 — No-double-mint

**Status: WORKS.** Source cannot be reprocessed and output cannot be resold as the source.
*Evidence: source-verified + runtime-probed.*

Two independent authorities hold: the unconditional per-source-lineage guard
(`value-added-processing.ts:592-597`, probe → `DUPLICATE_BATCH`) and the inventory
authority (`storage-logistics.ts:498-501`) that removes a fully consumed lot so no
`VAL-LOT-*` can be sold under the raw source id. Sale paths price processed lots from
the published product register, ignoring caller prices (`lat.md/crop-operations.md#Value-added
processing`). (committed-artifact + source-verified + runtime-probed.)

No double-mint on the live path. The guard is stricter than the doc wording, which is a
documentation-only mismatch (see stage 2).
