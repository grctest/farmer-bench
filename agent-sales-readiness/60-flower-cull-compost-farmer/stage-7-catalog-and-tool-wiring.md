# Stage 7 — Catalog and tool wiring

The catalog must carry a flower-cull product and a compost feedstock record, and disposal tools must be exposed and routed. The disposal tools route; the catalog rows do not exist.

## What works

- `manureStorageToolEntries` (`tools/registry/manure-storage.ts#manureStorageToolEntries`) exposes compost build/turn/apply and is spread into the dispatcher; `buildCompostPile` is called at `:149`.
- Waste tools `collect_waste` and `contain_spill` call `chargeWasteDuty` (`tools/registry/operations.ts:204,355`), so duty costs are real postings.
- The donation/neighbour tool family calls `deriveDonationTransferId`, `resolveDonationLot`, `foodBankIntakeOf` and `lotConsumptionBlock` (`tools/registry/community.ts:1228-1267`), so the safety gate is on the live route.
- `catalog/data/products/manifest.json` and `catalog/data/products/soil_amendment.json` carry input products; compost is a documented soil amendment (`lat.md/crops.md:51-57`).

## What is broken or missing for an AI agent

- No flower-cull product exists in `catalog/data/products/**`; the keyword sweep finds no `flower`, `cull`, `bunch` or `florist` id in any catalog file.
- No compost feedstock record accepts a flower lot: `buildCompostPile` takes only `facilityId` + `feedstockKg` (`manure-storage.ts:685-690`) and stamps a herd species (`:719`).
- No `flower_cull` waste duty (`waste-system.ts:63-74`) and no `florist_cull` grade (`grade-discounts.ts:19-56`, `food-safety.ts:408-416`).
- The nearest verified owners are the **manure/compost path** (`manure-storage.ts#buildCompostPile`, `tools/registry/manure-storage.ts#manureStorageToolEntries`) and the **generic waste-duty table** (`waste-system.ts#WASTE_DUTY_KINDS`); extend those rather than inventing a separate flower dispatcher route.

## How to fix

1. Add a `flower_cull` product record to `catalog/data/products/` with a zero or nominal value and a cull grade, registered in `catalog/provisional.ts#PROVISIONAL_REGISTER`.
2. Extend `buildCompostPile` (`manure-storage.ts:685-735`) to accept that product as feedstock and debit its lot.
3. Add the `flower_cull` duty kind (`waste-system.ts:63-89`) so the existing `collect_waste` route can charge it.

## Evidence

- `src/farmbench/tools/registry/manure-storage.ts:149`; `engine/manure-storage.ts:685-735`; `tools/registry/operations.ts:204,355`; `tools/registry/community.ts:1228-1267`; `engine/waste-system.ts:63-89`; `catalog/data/products/manifest.json`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('catalog_list', { domain: 'products' })` and grep the result for `flower|cull`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-verified absence from JSON catalog files. [[lat.md/catalog-domains#Products, markets, and finance]]
