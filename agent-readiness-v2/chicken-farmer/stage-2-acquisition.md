# Stage 2 — Acquisition: buying birds, feed and housing

**Agent goal:** buy layers/chicks/broilers, buy ration and bedding, and confirm housing headroom before placing birds.

**Intent:** `lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/events-markets.md#Markets and prices`.

## Intended behavior

`buy_livestock` is the enabling tool and must be advertised before a herd exists (`lat.md/tool-catalog.md#Field and animals`: "Livestock mutation tools are advertised only once a herd exists, through the registry's state availability predicate" — purchase itself is the exception). `order_input` is wired to catalog products and schedules next-morning delivery (`lat.md/machinery-labor.md#Inputs and upkeep`). Feed/water reserves and mortality are governed by `reserveCoverageDays` and `dailyMortality` (`lat.md/nutrient-herd-detail.md#Reserves and mortality`; `src/farmbench/engine/livestock-reserves.ts:176,240`). Capacity is supposed to be enforced by `checkHousingCapacity` over `HOUSING_KINDS` (`lat.md/livestock-systems.md#Housing and grazing`; `src/farmbench/engine/housing.ts:31,334`).

## What works now (verified, seed 1)

- `buy_livestock` is registered with no availability predicate and posts a balanced ledger entry. Probe: +100 layers → `H-001` head 160, 35,000¢ charged (350¢/head); +50 broilers → new `H-002`, 20,000¢ charged (400¢/head). Species caps exist in `HERD_CAPACITY_CAPS` (layer 1,500 / broiler 2,500) at `src/farmbench/tools/livestock/registry-livestock-sales.ts:595-603` and over-cap purchases return `HOUSING_CAP_EXCEEDED` (`:665-675`).
- `order_input` works from catalog prices and schedules delivery. Probe: 1,000 kg layer-ration → 34,200¢ (supplier discount from 38,000¢ gross), 500 kg straw-bedding → 5,400¢, both `dueDay: 2`.
- **CF-1 FIXED:** provider schemas for `buy_livestock` and `manage_livestock` now contain `speciesId`, `head`, `headCount`, `inventoryLotId`, `quantityKg`, `quantityL`, `product`, `productId`, `housing` etc. This is because `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24-152`) and `registry.ts#fallbackInputSchema` uses it (`src/farmbench/tools/registry.ts:224-228`). A native caller can express every handler-read argument.
- **CF-7 FIXED:** buying 1,000 layers returns `OK` and the next day advances without an invariant crash. `GENETICS_LEDGER_CAP = 400` (`src/farmbench/engine/livestock-cohorts.ts:75`) now matches `MAX_ADVANCED_SYSTEM_ENTRIES = 400` (`src/farmbench/engine/state/invariants-advanced-systems.ts:33`).
- **CF-8 FIXED:** two rationed input orders in one morning no longer crash. The ETA notice now uses `uniqueNoticeId` (`src/farmbench/tools/registry/inputs.ts:268-269`; `src/farmbench/core/ids.ts:116`). Probe: two orders day 1, no duplicate-notice failure on the next tick.
- Arrival standstill is enforced: `manage_livestock sell` immediately after a purchase returns `STANDSTILL_BLOCK` with `daysRemaining: 6` (`src/farmbench/engine/livestock-husbandry.ts` via `arrivalStandstill`). This is intended food-safety behavior, not a bug.

## What is broken or missing now

**CF-11 (Medium, still open) — housing structures do not gate chickens.** `buyLivestock` still resolves capacity from the hard-coded `HERD_CAPACITY_CAPS` table (`src/farmbench/tools/livestock/registry-livestock-sales.ts:595,665`), and `placeChicks` from `HERD_HOUSING_CAPS` (`src/farmbench/engine/poultry.ts:257-260`; `src/farmbench/engine/livestock-constants.ts:7`). Neither calls `checkHousingCapacity` nor reads `state.housings`; the two cap tables are duplicates. Creating or buying a coop via `create_housing` does not change how many chicks can be placed, and the `readiness.herdCare.housingHeadroom` number in observation (`src/farmbench/engine/observe.ts:196`) remains decorative for poultry. No crash or money leak results, but the documented housing/overstocking mechanic (`lat.md/livestock-systems.md#Housing and grazing`) is inert for this persona.

**Residual (no ID) — buying feed needs cash up front and delivery is next-day.** Probes confirm an empty-feed flock starves quickly; a chicken agent must order ration before the first `feed` call. This is documented behavior (`lat.md/nutrient-herd-detail.md#Reserves and mortality`) but the `manage_livestock feed` tool does not surface `enablingTool: 'order_input'` when `feedReserveKg` is zero. Low impact.

## Exact fixes

1. In `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:624-675`) and `placeChicks` (`src/farmbench/engine/poultry.ts:238-260`), resolve the herd's `housingId` (if any) and call `checkHousingCapacity(housing, assignedHead, incomingHead)` from `src/farmbench/engine/housing.ts:334`; fall back to the published species cap with an explicit notice when no housing is assigned.
2. De-duplicate `HERD_CAPACITY_CAPS` (`registry-livestock-sales.ts:595`) and `HERD_HOUSING_CAPS` (`livestock-constants.ts:7`) into one table in `livestock-constants.ts` imported by both sites.
3. Make `readiness.herdCare.housingHeadroom` (`src/farmbench/engine/observe.ts:196`) derive from the same `checkHousingCapacity` result so observation stops advertising a decorative number.
4. Add a regression test: create a coop with capacity below the species default, buy/placing beyond it, and assert `HOUSING_FULL` / `HOUSING_CAP_EXCEEDED`.
