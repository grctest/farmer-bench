# Stage 2 — Lines

**Works (source-verified + runtime-probed).** `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:44`) is the single published register of yields, costs, prices and shelf-life bands. Live callers: `buildProcessingLine` (`:502-521`), `processValueAddedBatch` (`:587`), `finishedGoodPriceCentsPerKg` (`:195-205`), and the read tool (`tools/registry/value-added-processing.ts:104`, runtime-probed via `get_value_added_status`). `MAX_PROCESSING_LINES = 6` caps owned lines (`:277`, `:515`).

**Recently tightened behaviour (finding F-04, LOW).** `processValueAddedBatch` now rejects any second pass over a source lot: `duplicate = batches.some(batch => batch.sourceLotId === source.id)` → `DUPLICATE_BATCH` (`value-added-processing.ts:592-596`). The prior version allowed reprocessing once the first output lot was fully sold. Operationally a raw lot with a remainder can no longer be finished after the first batch sells, so capacity can be stranded even though the grain is still on hand.

**Fix.** Permit a new batch when the prior output lot for that source lineage has zero remaining quantity, while keeping the `DUPLICATE_BATCH` guard while output is still live; this restores the earlier intent without allowing double labour/energy posting.

Grounding: `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`.
