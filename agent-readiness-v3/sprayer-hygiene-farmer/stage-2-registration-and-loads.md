# Stage 2 - Registration and loads

## Intended behavior

The agent registers one or more sprayers, loads products with known mode-of-action classes, and keeps loads/stock within bounded, visible records. `lat.md/compliance-trade#Sprayer hygiene and changeover` says `PRODUCT_MODE` maps the four crop-protection products to mode classes and `registerSprayer`/`inventoryPesticide` create the opt-in seam.

## What works now (probe/code verified on seed 1)

- `manage_sprayer {action:'register', machineId}` creates the hygiene seam and is idempotently guarded: a second register returns `ALREADY_CONTAINED` (`src/farmbench/engine/sprayer-hygiene.ts:168-193`; probe P1). Cap `MAX_SPRAYER_MACHINES = 12` (`:30`).
- `PRODUCT_MODE` maps `herbicide-broadleaf -> broadleaf`, `herbicide-grass -> grass`, `insecticide-generic -> insecticide`, `fungicide-generic -> fungicide` (`sprayer-hygiene.ts:17-22`); `productMode` is the single resolver (`:24-27`).
- `manage_sprayer {action:'inventory', productId, quantityL, shelfLifeDays}` records a dated, bounded pesticide lot priced with an expiry (`inventoryPesticide`, `:409-444`; `MAX_STORAGE_RECORDS = 24`, `:33`). Probe P1: storing 100 L of `herbicide-broadleaf` with 10-day shelf life produced `expiryDay:11` and `efficacy:1` on day 1.
- Chemistry actually enters the spray inventory through the normal input channel: `order_input {product:'herbicide-broadleaf', quantity:200}` posts a catalog price and delivers a lot the next morning (probe P2: `L-PO-000002`, 200 L, +370,000c billed; lots present on day 2). `createSprayWorkOrder` then checks `requestedL <= availableL` (`src/farmbench/tools/registry-work-orders.ts:999-1013`).
- Pesticide storage records and the spray-inventory lots are separate: `inventoryPesticide` tracks shelf-life/efficacy on the hygiene seam; `order_input` supplies the litres consumed by a spray work order. Both are live.

## What is broken or missing now

- **F-08 (Medium):** `inventory`, `rinsate`, and `notify` all require the seam to already exist and return `NOT_FOUND` without an enabling hint (probe P1b: `inventory` as the first call on a fresh run failed until `register` was called). Registration is the only seam creator.
- **F-09 (Medium):** the catalog ships five crop-protection SKUs (`src/farmbench/catalog/data/products/crop_protection.json:1-54`) but `PRODUCT_MODE` covers only four. `fungicide-blight` has no mode, so `inventoryPesticide` rejects it (`VALIDATION_ERROR`, probe P1) and `recordSprayResidue` would write `residueMode: undefined`, making changeover undecidable for that product.
- **Registration accepts arbitrary ids:** `registerSprayer` checks only non-empty string, duplicates, and cap (`sprayer-hygiene.ts:173-181`); it never verifies the id exists in `state.machinery.machines`. An agent can register a phantom sprayer, and the seam/cleanout accounting will treat it as real. (The sibling audit's cleanout gate consumes this list directly - see `markets-specialty.ts:211-231`.)
- Mode-of-action classes are published but not enforced at load time: there is no check that a load's mode matches the machine's previous mode at registration or inventory time; the only mode comparison is `changeoverReason` at spray booking, which is dead in normal play (stage 3).

## Exact fixes

1. Validate `machineId` against `state.machinery.machines` in `registerSprayer` (`src/farmbench/engine/sprayer-hygiene.ts:173-181`) and return `UNKNOWN_ID` with an enabling hint naming `buy_machine` otherwise.
2. Add `'fungicide-blight': 'fungicide'` to `PRODUCT_MODE` (`sprayer-hygiene.ts:17-22`) so all catalog crop-protection SKUs have a mode.
3. Return `NOT_FOUND` with `enablingTool: 'manage_sprayer register'` from `inventoryPesticide`/`disposeRinsate`/`notifyPollinators` when the seam is absent (`:418, :330, :384`).
