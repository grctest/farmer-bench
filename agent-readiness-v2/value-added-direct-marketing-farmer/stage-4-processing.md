# Stage 4 — Processing

Intent: two tiers — wash/pack/cooling/grading upgrades a raw lot's grade and value; value-added lines consume a raw kg lot and mint a graded finished lot with yield, labour, energy and shelf life ([crop-operations](../../lat.md/crop-operations.md) — Value-added processing, Specialty post-harvest; [tool-catalog](../../lat.md/tool-catalog.md) — Crop and animal expansion; [enterprise-economics](../../lat.md/enterprise-economics.md) — Chains and sale paths).

## What works — post-harvest tier

`processHarvestLot` (`src/farmbench/engine/postharvest.ts:175-270`, tool `process_harvest_lot` at `src/farmbench/tools/registry/crop-animal-expansion.ts:77-106`) mutates real state: per-line/per-day capacity (`:196-206`), labour and utilities debited with a balanced posting (`:207-243`), quantity trimmed by `trimLossPct`, lot value re-priced by `valuePremiumPct`, grade set to `A` (`:215-233`), and `processedKg[dayKey][lineId]` incremented (`:260-264`). Probe: `process_harvest_lot {lotId:'L-002', lineId:'POST-0-1'}` → `OK {costCents:50000, premiumCents:13270}`.

## What works — value-added tier (verified end-to-end with seed 1)

`processValueAddedBatch` (`src/farmbench/engine/value-added-processing.ts:258-390`, tool at `src/farmbench/tools/registry/value-added-processing.ts:39-63`) is fully functional:

- Consumes the raw lot through `consumeInventoryQuantity` (`:315-319`; guard at `src/farmbench/engine/storage-logistics.ts:204-235`).
- Charges labour at `25c/min` and energy per kg (`:297-303`), posting a balanced `labor`/`utilities`/`cash` entry (`:331-352`).
- **Values the finished lot from the engine sale register (v1 F-04 FIXED).** Each `PROCESSING_LINES` profile now carries `salePriceCentsPerKg` (`:25-86`), and `outputValueCents = Math.round(profile.salePriceCentsPerKg * outputKg)` (`:314`) replaces the old raw-per-kg rule. Probe: 99.79 kg / 9,406c milk → 10.98 kg `processed_cheese` valued **93,330c** (8,500c/kg), with a batch cost of 42,660c — a positive per-batch cash margin.
- Mints a graded finished lot `{productId:'processed_${line.kind}', unit:'kg', grade:profile.grade}` (`:357-367`) and appends a `ProcessingBatchState` with a dated shelf life (`:321-330`).
- Tracks per-day capacity across batches (`:275-292, 378-384`).

## What is broken or missing now

### Post-harvest `processHarvestLot` zeroes the source lot (finding N-2, High)

When the whole lot fits the remaining daily capacity, `quantityKg = Math.min(lot.quantity, remaining)` equals the full lot, and the lot is rewritten with `quantity: Math.max(0, lot.quantity - quantityKg) = 0` while retaining `valueCents: processedValue` (`postharvest.ts:205, 228-233`). Probe: `L-002` went from `{quantity:2000, valueCents:76000, grade:undefined}` to `{quantity:0, valueCents:86990, grade:'A'}`. The premium is stranded on a quantity-0 lot that no sale tool can consume (`sellSpotLot` requires `quantity > 0`; `src/farmbench/engine/markets.ts#sellSpotLot`). No output lot with the kept kilograms is minted. This is the "greenhouse processHarvestLot may zero lots" gap acknowledged in `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` and is still present in current code.

### Value-added raw-input reachability (finding N-1, High)

Only the milk-fed cheese/butter lines are reachable; `produce` and `meat` kg inputs have no public producer (see stage 2). `rawInputProductId` (`:107-120`) exists but is applied only in the `collect` tool (`registry-livestock.ts:527`), not in the processor gate itself (`:272`).

### Capacity and compliance residuals

- Whole lots larger than `capacityKgPerDay` are rejected rather than partially processed (`value-added-processing.ts:280-292`; stage 3).
- No `value_added` lifecycle chain, residue test for `processed_*`, or withdrawal propagation through `ProcessingBatchState` (`:144-154`) — stage 2 / F-10.
- `send_to_processing` is not this tool: `src/farmbench/tools/registry/markets.ts:1263-1268` is the livestock-carcass receivable path (F-12).

## Exact fixes

1. Fix the zero-lot bug in `postharvest.ts#processHarvestLot`: when `quantityKg === lot.quantity`, either (a) write the processed kilograms and premium onto a **new** output lot id while setting the source lot to quantity 0/value 0, or (b) leave the source lot at `keptKg` with `processedValue` and credit the trim loss explicitly. Add a regression asserting the post-process lot has `quantity > 0` and that `sell_spot`/`sell_direct` can consume it.
2. Apply `rawInputProductId(productId)` inside `processValueAddedBatch`'s gate (`value-added-processing.ts:270-274`) and add public `produce`/`meat` kg lot producers (stage 2 / N-1).
3. Process `Math.min(source.quantity, capacity - processedKg)` and scale costs/output (stage 3 / F-11).
4. Add the `value_added` chain and provenance/withdrawal fields (stage 2 / F-10).

See [findings-and-fixes.md](findings-and-fixes.md) N-2, N-1, F-04, F-10, F-11, F-12.
