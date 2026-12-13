# Stage 1 - Orientation

Prompt stage 1: do observation tools surface source lots, processed outputs and
inventory quantities before any transformation?

## What works

- The observation carries the full inventory lot list (id, product, quantity,
  unit, value, grade) plus the storage and post-harvest views -
  `src/farmbench/engine/observe.ts#buildObservation` (`3336-3424`), storage
  seam in `engine/state/storage-state.ts`.
- `get_value_added_status` lists owned lines, batches with age/shelf life,
  and every finished `VAL-LOT-*` with the engine-controlled price and expected
  revenue - `src/farmbench/tools/registry/value-added-processing.ts:167-295`.
- `get_postharvest_status` lists installed lines, today's processed kg per line
  and remaining daily capacity - `tools/registry/crop-animal-expansion.ts:136-170`.
- `get_enterprise_status` reports energy sites (capacity, condition, settlement
  day, decommission liability), digesters and the digestate lots in inventory -
  `tools/registry/diversification.ts:424-560`.
- The enabling tools are visible before transformation: `build_processing_line`,
  `process_value_added_batch`, `build_postharvest_line`, `process_harvest_lot`,
  `convert_field_to_energy`, `settle_energy_contracts`, `build_digester`,
  `settle_biogas_revenue`, `apply_digestate`
  (`tools/registry/value-added-processing.ts:85-316`,
  `tools/registry/crop-animal-expansion.ts:75-135`,
  `tools/registry/diversification.ts:190-424`). The `packaged` argument is in
  the generated fallback surface (`tools/input-schema-fallbacks.ts:249`).
- Output lots keep their lineage: `processedFromLotId` on the finished lot
  (`value-added-processing.ts:958-970`), `sourceLotId` on the graded lot
  (`postharvest.ts:578-592`), `sourceLotId` on the batch
  (`value-added-processing.ts:895-900`).

## What is broken or missing

1. **OF-03 - the finished-lot revenue readout ignores two sale blocks.**
   `get_value_added_status` zeroes expected revenue only for
   `batch.spoiled === true` or an expired shelf life
   (`value-added-processing.ts tool:249-257`), while `finishedGoodSaleGate`
   also blocks `WITHDRAWAL_ACTIVE` and `TRACEABILITY_INCOMPLETE`
   (`engine/value-added-processing.ts:517-572`). A lot under an active herd
   withdrawal is displayed with positive expected revenue although every sale
   outlet refuses it.
2. **The status read does not publish remaining source quantity.** After a
   partial batch the source lot's remaining kg is only in the `process` call's
   result data (`remainingSourceQuantity`, `remainingSourceKg` -
   `value-added-processing.ts:990-1001`), not in a later read. The agent must
   re-derive it from inventory.
3. **Digestate has no dedicated readiness read beyond the lot row** - the
   digester block lists lots and kilograms but not which field last received
   digestate or when it can next be applied (`field.lastDigestateDay` stamps
   are written at `engine/diversified-enterprises.ts:1585-1600` but not
   projected as a per-field read).

## Fix

- Use `finishedGoodSaleGate`/`gradedLotSaleGate` inside the status tool so the
  displayed expected revenue matches the sale outlet, and publish the block
  code with its enabling tool (OF-03).
- Add `remainingSourceKg` per lot (or per batch) to the status payload.
- Project the per-field digestate stamp and next application day in
  `get_enterprise_status`.
