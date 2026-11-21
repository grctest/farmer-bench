# Stage 4 — Daily care

## Intended behavior

`lat.md/livestock#Herds` and `lat.md/community-welfare#Animal care` say care ledgers expose due feed, water, bedding, vet and inspection work (`CARE_TASK_SPECS` in `src/farmbench/engine/care.ts:43`). `lat.md/livestock-systems#Species-specific husbandry` defines paid poultry chores (brooder checks, litter, egg collection) with real state effects; `lat.md/nutrient-herd-detail#Reserves and mortality` covers feed/water reserves, quality and mortality.

## What works now

- `manage_livestock` core actions `feed`, `collect`, `water`, `sell` dispatch through an explicit handler table (`src/farmbench/tools/livestock/registry-livestock.ts:1434-1441`, dispatch at `:162-176`). `feedLivestock` (`:264-...`) requires an `inventoryLotId` of a delivered ration lot and updates feed reserve, ration completeness and care ledger; `waterLivestock` (`:869-...`) requires `quantityL` and a working `water_system` structure, with a repair path via `waterAction: 'repair'`.
- Seed-1 probe: ordering `layer-ration`, ending a day for delivery, then daily `feed({inventoryLotId:'L-PO-000002', quantityKg:30})` + `water({quantityL:20})` produced `productUnits` 39.1 → 78.2 → 117.3 over successive days, and `collect({product:'eggs'})` minted inventory lot `LIV-H-001-0-6-morning-51` with quantity 156 eggs, value 4,160¢. Care ledgers updated (`hasLedger: true`).
- `DAILY_COLLECT_PRODUCTS` restricts layer collect to `eggs` (`registry-livestock.ts:183-202`), and `collectLivestock` rejects other products with `VALIDATION_ERROR` + `enablingTool: 'process_livestock'`; the egg→spent-hen relabel exploit is closed (CF-5).
- Species chores are functional under their real names. Seed-1 probe: `register_species_detail({herdId:'H-001', species:'layer'})` → OK; `perform_species_chore({chore:'manage_litter'})` → OK cost 1,400¢; `collect_eggs` → OK cost 700¢. Chore ids are `check_brooder`, `manage_litter`, `collect_eggs` (`src/farmbench/engine/species-husbandry.ts:15-58`); the prompt's `manage_species_detail` name is stale (CF-21).
- `husbandry_task` works: `bedding` → OK (health +0.5, care ledger written) and `vaccinate` → OK (cost 5,000¢, efficacy 1.0). `manage_predation register` and `status` work (`src/farmbench/tools/registry/predation.ts:40-100`); `manage_herd_work status` and `manage_shop status` respond.
- Feed reserve and mortality math is live: `updateLivestock` shortfall logic at `src/farmbench/engine/livestock.ts:220-265`, and `cohortDailyMortalityRate` + disease/thermal/condition terms at `src/farmbench/engine/livestock-tick.ts:770-783`.

## What is broken or missing now

- **CF-18 impact on care:** feeding and watering a *registered* flock sustains head but produces no eggs until the 147-day cycle completes; daily-care effort yields no output for the first third of the season.
- **CF-19 (NEW, LOW):** `src/farmbench/engine/livestock-reserves.ts#dailyMortality` (`:176`) and `#reserveCoverageDays` (`:240`) are documented as the reserves/mortality helper, but `mortalityCheck` (`src/farmbench/engine/livestock.ts:141-150`) that calls them is flagged as a superseded stub (`src/farmbench/engine/livestock-tick.ts:2-5`); the live tick uses its own mortality stack. The effort between docs and live path is cosmetic for poultry.
- The per-product bucket `productUnitsByProductId` (`src/farmbench/engine/state/herd-state.ts:121`) is only partially wired: night ticks still accrue only the shared pool, so a species with multiple daily outputs would need completion. Poultry has one daily output, so this is harmless (residual of CF-5).

## Exact fixes

- Fix CF-18 first (stage 3) so daily care produces output from a registered flock.
- Either wire `dailyMortality` into the live tick in `src/farmbench/engine/livestock-tick.ts` or remove the stale `mortalityCheck` re-export and update `lat.md/nutrient-herd-detail#Reserves and mortality` to point at the live mortality expression.
- If a second poultry daily output is ever introduced, accrue `productUnitsByProductId[product]` in `updateLivestock` and read only that bucket in `resolveProductUnitDraw` (`registry-livestock.ts:163-202`).
