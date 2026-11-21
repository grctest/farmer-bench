# Stage 4 — Daily care: feed, water, eggs, litter and predators

**Agent goal:** keep feed/water reserves positive, collect eggs daily, run paid species chores (litter, brooder check, egg count) and predation controls, and keep bedding/welfare acceptable.

**Intent:** `lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Species-specific husbandry`, `lat.md/livestock-systems.md#Predation and barn hygiene`, `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/tool-plumbing.md#Livestock action tables`.

## Intended behavior

`manage_livestock` dispatches `feed`/`water`/`collect` through explicit handler tables (`src/farmbench/tools/livestock/registry-livestock.ts`; `lat.md/tool-plumbing.md#Livestock action tables`). Ration completeness is scored by `evaluateRation` (`src/farmbench/engine/livestock-ration.ts#evaluateRation`). Species chores are paid, interval-gated actions on an optional herd seam (`lat.md/livestock-systems.md#Species-specific husbandry`; `src/farmbench/engine/species-husbandry.ts:15,88,263`). Predation risk, controls, barn hygiene and Night events run on another optional seam (`lat.md/livestock-systems.md#Predation and barn hygiene`; `src/farmbench/engine/predation.ts:161,252,321,362`). Feed/water shortfalls drive `reserveCoverageDays` / `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:176,240`).

## What works now (verified, seed 1)

- **CF-1 FIXED:** `manage_livestock`'s provider schema now carries the action-specific arguments (`inventoryLotId`, `quantityKg`, `quantityL`, `product`, `cullClass`, `doseMlPerHead`, `waterAction`, …) via `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:24-152`). A provider-generated feed/water/collect call is now formable from the advertised schema; this was the top v1 blocker.
- `feed` → `OK`: feeding lot `L-002` (layer-ration) at 100 kg raised `feedReserveKg` to 100 and set `feedReserveValueCents`/ration quality (`src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock:214`). A single layer-ration lot is a complete ration for layers (`src/farmbench/engine/livestock-ration.ts:53-57`), so a simple agent can feed correctly.
- `water` → `OK` with `quantityL: 100` and a working `water_system` structure on the opening farm (`src/farmbench/tools/livestock/registry-livestock.ts` water handler). Note the `quantityL` argument is required; a bare `water` call returns `VALIDATION_ERROR` — a probe-argument detail, not a defect.
- `collect({ product: 'eggs' })` → `OK`: probe minted an `eggs` lot of 1,253 eggs worth 33,413¢ and debited the herd's `productUnits` via `decrementProductUnits` (`src/farmbench/tools/livestock/registry-livestock.ts:185-202,687-698`).
- **CF-5 FIXED (exploit closed):** `collect({ product: 'spent-hens' })` now returns `VALIDATION_ERROR` with `enablingTool: 'process_livestock'`. `DAILY_COLLECT_PRODUCTS` restricts daily collection to `eggs`/`milk`/`wool` (`src/farmbench/tools/livestock/registry-livestock.ts:150-161,475-489`), so egg units can no longer be relabelled as higher-value cull/meat lots. Residual per-product-pool seam noted in [findings-and-fixes.md](findings-and-fixes.md#cf-5--high--collect-shared-product-units-fixed-exploit-closed-per-product-seam-partial).
- Species chores work: `register_species_detail` → `OK`; `perform_species_chore({ chore: 'manage_litter' })` → `OK`, cost 1,400¢, updates litter condition (`src/farmbench/engine/species-husbandry.ts:88,263`; `SPECIES_CHORES` at `:15` includes poultry litter, brooder and egg-collection chores).
- `manage_predation({ action: 'register' })` → `OK` on a layer herd (`src/farmbench/engine/predation.ts:161`); Night predation, barn-hygiene and control efficacy now run on owner-only farms thanks to CF-2 (`src/farmbench/engine/labor-system.ts:535-556`).

## What is broken or missing now

**CF-10 (High, still open).** Daily egg accrual itself is real, but it is computed from `animal.daily_product_units_per_head` for every non-dairy herd without consulting `poultryCycle` (`src/farmbench/engine/livestock-tick.ts:697-732`). Probe: after placing 95 chicks on day 23 (batch still `rearing`, 126 days from lay), head went 60 → 155 and `productUnits` rose 1,122 → 1,253.75 in one day. Pullet feed is booked at adult egg output; the 126-day rearing investment has no economic meaning. Fix in [stage 6](stage-6-production.md).

**CF-9 (High, still open).** After a laying batch exists, `advanceLayerProgramNight` multiplies the stored pool nightly (`src/farmbench/engine/poultry.ts:421-424`), so a 96 %-shell/14 h flock loses ~4 % of collected-but-unsold eggs per night. An agent that batches egg sales instead of selling daily is penalized. Fix in [stage 6](stage-6-production.md).

**CF-11 (Medium, still open).** Housing capacity for placement is hard-coded, not structure-based (see [stage 2](stage-2-acquisition.md)).

**Residual (no ID).** `get_herd_status`/care reasons expose due feed/water/bedding/vet/inspection (`src/farmbench/engine/care.ts:213`), but `manage_livestock feed` does not tell an agent with zero reserves to call `order_input` first. The feed/water prerequisite for `water` is a `water_system` structure, which the opening farm has; it returns `PREREQUISITE` with `enablingTool: 'repair_infrastructure_asset'` otherwise (F5 fix, `implementation-status.md:38-39`). Documented, low impact.

## Exact fixes

1. Restrict/gate layer egg output on lifecycle phase (CF-10): in `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:697`), set `productUnitsPerHead = 0` when the herd has a `poultryCycle` whose batches are all `incubating`/`rearing`, or derive `layingHead` from `batch.birdCount` once a batch flips to `laying`. Add a 126-day regression test.
2. Move the lay multiplier into accrual (CF-9): remove `poultry.ts:421-432`'s `productUnits` mutation; persist `layMultiplier` on the batch and multiply the layer tick's daily `productUnitsPerHead`; add a test asserting stable positive daily increment at 14 h light.
3. Make `manage_livestock feed` return `enablingTool: 'order_input'` when `feedReserveKg` is zero, and document `quantityL` on `water` in the tool description.
4. Route placement capacity through `checkHousingCapacity` (CF-11 fix in stage 2).
