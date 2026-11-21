# Stage 2 — Acquisition

## Intended behavior

The agent buys pigs or breeders, orders feed and minerals, optionally mixes TMR, and stays within housing/stocking capacity. `lat.md/catalog-loaders#Animals, apiary, genetics` covers `loadAnimalCatalog`; `lat.md/tool-catalog#Field and animals` registers `buy_livestock` and livestock tools; `lat.md/machinery-labor#Inputs and upkeep` describes `placeInputOrder`; `lat.md/livestock#Herds` gives `HERD_HOUSING_CAPS`; `lat.md/tool-domains#Schema fallbacks` requires provider schemas to expose real arguments.

## What works now

- `buy_livestock` is reachable and functional. Seed-1 probe: `buy_livestock({ species: 'pig', head: 40, housing: 'confined' })` → `OK`, herd H-002, 40 head, 30,000¢/head, 12,000,000¢ total. The alias `pig` resolves through `canonicalSpeciesId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:757-764, 804`), which also accepts `hog` and `swine_finish`. This closes v1 F11 for the buy path.
- Cash now derives from the ledger (`accountBalanceCents`, `registry-livestock-sales.ts:1012`), closing v1 F20 / SP-14.
- `order_input` works for all four ration components in one round. Seed-1 probe placed four same-day orders (cattle-grain, soy-meal, fodder-roots, mineral-mix) with no duplicate-notice crash; each returned `OK` with a `dueDay`/`etaTick`, and all four lots arrived by day 3. The dedup is `uniqueNoticeId` applied at `src/farmbench/tools/registry/inputs.ts:268` (v1 F1 / SP-F1 FIXED).
- `fodder-roots` is now a buyable catalog SKU (`src/farmbench/catalog/data/products/feed.json:37`, price 20¢/kg), so the complete swine ration can be assembled entirely from catalog products.
- Provider fallback schemas include `species`, `speciesId`, `head`, `headCount`, `quantityKg`, `unit`, `product`, `inventoryLotId` (`src/farmbench/tools/input-schema-fallbacks.ts:82-98`), closing v1 F4 / SP-F3.
- `mix_tmr` is registered (`src/farmbench/tools/registry/inputs.ts:365`) and the housing tool surface exists (`lat.md/tool-catalog#Field and animals`).
- Genetics ledger cap is 400 (`src/farmbench/engine/livestock-cohorts.ts`), so a 40-head purchase no longer crashes the next tick (v1 F5 / SP-F5 FIXED).

## What is broken or missing now

- **SP-2 (Medium, PARTIAL): species keys still diverge internally.** Buy/sell now share `canonicalSpeciesId`, but breeding uses `sow` (`src/farmbench/engine/livestock-breeding.ts:36`), market classes use `hog` (`src/farmbench/engine/market-rhythm.ts:30-33`), calibration uses `swine_finish` (`src/farmbench/engine/calibrated-livestock.ts:44`), and rations/health use `swine`. Partial resolvers exist (`herdBreedingSpecies` at `livestock-breeding.ts:271-282`, `CALIBRATED_SPECIES_BY_ID` at `src/farmbench/engine/livestock-tick.ts:84-91`), but there is no single canonical lookup used everywhere.
- **Housing is validated at purchase but not on ration-card nutrition.** `buy_livestock` accepts `confined`/`range` (probe: `confinement` was rejected with `allowed: ['confined','range']`), but the housing→welfare band matrix is still not consumed at purchase (`HOUSING_GUIDE_MATRIX` only read by `getHousingGuide`; see stage 5).
- **Feed delivery is next-morning, not instant.** `order_input` returns `etaTick`, and a day-1 feeder that tries to feed before delivery sees no lots; the agent must advance a day first. This is documented behavior, but it compounds SP-19 (water) on day 1.

## Exact fixes

1. Extract one `canonicalSpeciesId()` (already at `registry-livestock-sales.ts#canonicalSpeciesId`) into a shared leaf module and use it for breeding (`livestock-breeding.ts#BREEDING_WINDOWS` lookups), market classes (`market-rhythm.ts#WEIGHT_CLASSES`), calibration (`calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`) and ration lookups, so `pig`/`hog`/`sow` all resolve before keying.
2. Consume `HOUSING_GUIDE_MATRIX` in `buy_livestock` (`registry-livestock-sales.ts#buyLivestock`) to reject incompatible species/housing pairs at purchase time (see stage 5 fix).
3. Add a `pendingInputs` / delivery-ETA notice (already in `buildObservation`) to the stage-1 cheat-sheet so the agent does not attempt to feed before the delivery tick.
