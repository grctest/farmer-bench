# Findings and fixes — output-feeds enterprise farmer

Severity: HIGH = violates mint-once on a live tool path; MEDIUM = reconciliation/visibility gap; LOW = documentation mismatch.

## HIGH-1 — Value-added processing can mint twice from one source lineage

`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:592-603` defines `duplicate` only when a prior batch's `outputLotId` still has `quantity > 0`, and the source comment explicitly says "if the first output has been fully sold the raw remainder may be processed again." Combined with the per-line daily cap that forces partial batches (649–660) and `consumeInventoryQuantity` leaving a positive remainder (storage-logistics.ts:481–506), the same `sourceLotId` can yield two `VAL-LOT-*` outputs and two labour/energy postings. Live chain: `tools/registry/value-added-processing.ts:54` → `processValueAddedBatch:578` → `consumeInventoryQuantity:702`.

**Fix**: make the guard unconditional — `(valueAdded?.batches ?? []).some(batch => batch.sourceLotId === source.id)` returns `DUPLICATE_BATCH`. If intentional splits are desired, require an explicit `split: true` argument and allocate a new lineage id rather than reusing the source lot id.

## MEDIUM-1 — Processing lineage is not in the observation

`get_inventory` (`tools/registry/observe.ts#observeToolEntries`, order 2) returns raw lots; `Observation` (`engine/observe.ts#Observation`) has `valueAdded`/`postharvest` summary slices but no `{sourceLotId, outputLotId, batchId}` lineage list. An agent cannot prove mint-once from a single observation.

**Fix**: add optional `lineage` to `Observation`, populated in `buildObservation` from `extendedSystems.valueAdded.batches` and graded lots (`gradedFromLotId` to be stamped in `postharvest.ts#processHarvestLot`).

## MEDIUM-2 — `consumeInventoryQuantity` throws instead of returning a tool code

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481-506` throws `RangeError` on over-consumption. Tool handlers must pre-guard, or an oversized agent quantity becomes `HARNESS_ERROR` rather than a typed validation failure.

**Fix**: add `tryConsumeInventoryQuantity` returning `{ok:false, code:'INSUFFICIENT_QUANTITY'}` and migrate sale/digestate/value-added handlers to it; keep the throwing helper for internal invariant asserts.

## LOW-1 — Field-to-energy "input consumed once" framing does not match the mechanic

`engine/diversified-enterprises.ts#convertFieldToEnergy:559-678` consumes no inventory lot: it is a field conversion (`energyUse` seam, capital + liability postings, structure for NAV). `creditStandalonePowerSurplus` is advisory-only (`lat.md/enterprise-economics.md#Final energy settlement guards`). No phantom lot is created.

**Fix**: correct the prompt/doc phrasing; no source change needed. If a field-output sink is required, route harvest lots through `consumeInventoryQuantity` in a separate tool rather than overloading conversion.

## Non-findings (verified working)

- `processHarvestLot` rejects zero raw quantity and mints collision-checked positive graded lots — source-verified.
- `applyDigestate` consumes real digestate once and is single-shot per field/day — source-verified.
- `consumeInventoryQuantity` removes the lot at full consumption (no zero residue) — source-verified.
- All four cited tool handlers are registered and routed — runtime-probed for `process_value_added_batch`; source-verified for the others.
