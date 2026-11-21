# Stage 2 — Raw supply

Intent: the agent grows or buys raw lots, stores them with identity/traceability, and grades them before processing ([crop-operations](../../lat.md/crop-operations.md) — Hauling and storage / Quality grading; [marketing-channels](../../lat.md/marketing-channels.md) — Elevator and freight; [compliance-trade](../../lat.md/compliance-trade.md) — Food safety / Records and logbooks).

## What works now (verified, seed 1)

- **Harvest mints real, graded inventory lots.** `src/farmbench/engine/harvest.ts#harvestToInventory` creates a lot with `productId = cropId`, unit, grade and value; `src/farmbench/engine/crop-completion.ts` wires it through work-order completion. Harvest yield is now settled from `yieldPotential × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts`), so a planted crop produces a plausible saleable lot.
- **Storage logistics are real mutations.** `store_grain` / `manage_storage` settle bushel lots into structures with handling profiles, drying and spoilage (`src/farmbench/tools/registry/storage.ts`, `src/farmbench/engine/storage-logistics.ts`); `consumeInventoryQuantity` (`storage-logistics.ts:204-235`) is the shared over-draw-safe deplete used by processing and sales.
- **Lot identity is stable and traceability is structurally checked** by `src/farmbench/engine/food-safety.ts#traceabilityComplete` (`:169-176`).
- **Raw kg lots are now producible through the public tool surface (v1 F-02 FIXED for milk).** `manage_livestock {action:'collect', product:'milk', unit:'kg'}` converts the catalog's lb quote to kg via `LB_PER_KG` (`src/farmbench/engine/value-added-processing.ts:16`) and normalizes the product id to the exact processor input via `rawInputProductId` (`:107-120`). Probe with a staged lactating dairy herd: `collect` returned `OK {lotId:'LIV-H-D-...', productId:'milk', quantity:99.79, unit:'kg', valueCents:9406, sourceUnits:220, rawInput:'milk'}` (`src/farmbench/tools/livestock/registry-livestock.ts:522-538, 699-716`). The dispatcher-level regression `tests/unit/tools/wave-a-value-added.test.ts:89-176` proves the same path with a real session.
- **`process_livestock` mints saleable graded inventory (investigated, confirmed working).** `src/farmbench/tools/registry/animal-care.ts:738-905` consumes cull/processing head and appends a catalog-priced lot with `grade: 'A'` (`:883-890`), enforcing withdrawal and quarantine gates (`:803-835`). Probe on the layer herd: `process_livestock {herdId:'H-001', headCount:2}` returned `OK {productId:'spent-hens', quantity:2, unit:'head', valueCents:300, grade:'A'}`; a subsequent `sell_product {product:'spent-hens', quantity:1}` returned `OK` with `revenueCents:155` and increased cash. So cull/meat output is real, graded, and sellable — but see the input-mismatch caveat below.

## What is broken or missing now

### Canning, freezing and curing lines have no public raw kg producer (finding N-1, High)

The processor gate is exact: `source.unit === 'kg' && source.productId === profile.inputProductId` (`src/farmbench/engine/value-added-processing.ts:270-274`). The published inputs are `milk`, `produce`, `meat` (`:25-86`). Only `milk` has a public producer:

| Line input | Public path today | Result |
|---|---|---|
| `milk` | `manage_livestock collect unit:'kg'` from a dairy herd | Works (lactation + parlor + feed/water required: `registry-livestock.ts:490-508`, `:552-568`) |
| `produce` | none — harvest lots carry the crop id and crop unit, never `produce` | Canning/freezing unreachable |
| `meat` | none — `rawInputProductId` maps `pork`/`lamb`/`graded-carcass`/`meat-chicken` to `meat` (`value-added-processing.ts:110-119`), but `collect` rejects those as "not a daily collectable output" and points at `process_livestock` (`registry-livestock.ts:475-489`); `process_livestock` itself emits `spent-hens`/`pork`/`lamb`/etc. lots in `head`/`lb`, not a `meat` kg lot | Curing unreachable |

Consequence: 3 of 5 value-added processes are dead ends from the public surface. A probe without state injection cannot call `process_value_added_batch` successfully for canning/freezing/curing.

### Raw-supply traceability is shallow for processed goods (finding F-10, Medium)

`traceabilityComplete` only checks non-empty `id`/`productId` (`food-safety.ts:169-176`), and `residueTestRequired` only selects raw animal products (`food-safety.ts:14-24`). `processValueAddedBatch` does not call `matchingWithdrawalActive` (`value-added-processing.ts:258-390` contains no such call). Partial mitigation: milk collection itself blocks withdrawn/SCC/temperature-failed milk (`registry-livestock.ts:552-648`), so contaminated milk cannot enter the tank. There is still no `value_added` lifecycle chain to audit cleanout/label/traceability duties (`src/farmbench/engine/lifecycle-chains.ts:101-308,318`).

## Exact fixes

1. In `src/farmbench/tools/registry/animal-care.ts#process_livestock`, add an optional `unit:'kg'` + catalog-meat normalization (reuse `rawInputProductId`/`LB_PER_KG`) so a processed carcass lot is booked as `{productId:'meat', unit:'kg'}` and the curing line has a public input. Similarly, add a public `buy_raw_lot`/`deliver_as_lot` path (or extend `order_input` with `deliverAsLot`) that books a `{productId:'produce', unit:'kg'}` lot with a ledger debit for canning/freezing.
2. Alternatively, add an `inputProductIds` alias list to each `PROCESSING_LINES` profile and normalize inside `processValueAddedBatch` (`value-added-processing.ts:270-274`), mirroring `rawInputProductId`, so real crop ids (`pumpkin`, `potato`) and catalogue meat ids are accepted directly.
3. Carry `sourceLotId` and herd withdrawal status into `ProcessingBatchState` (`:144-154`) and gate finished-good sale on `matchingWithdrawalActive`/`residueTestOutcome`.
4. Add a `value_added` lifecycle chain in `src/farmbench/engine/lifecycle-chains.ts` with cleanout, label, traceability and withdrawal duties so `get_chain_audit` covers the enterprise.

See [findings-and-fixes.md](findings-and-fixes.md) F-02, F-10, N-1.
