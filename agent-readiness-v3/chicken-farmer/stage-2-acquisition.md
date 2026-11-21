# Stage 2 — Acquisition

## Intended behavior

`lat.md/livestock#Herds` points to `HERD_HOUSING_CAPS` for capacity and `lat.md/livestock-systems#Housing and grazing` to `checkHousingCapacity` / `HOUSING_KINDS` for headroom. `lat.md/tool-catalog#Field and animals` says livestock mutation tools are advertised once a herd exists. `lat.md/machinery-labor#Inputs and upkeep` covers feed ordering through `order_input`.

## What works now

- `buy_livestock` is registered and functional. Seed-1 probe: `buy_livestock({speciesId:'layer', headCount:40})` → `OK`, `costCents: 14000`, `pricePerHead: 350`, `housing: 'confined'`; head rose from 60 to 94 after the day's attrition. A 1,000-head buy also succeeded (`costCents: 350000`, head 1,060), confirming the genetics-cap fix (CF-7: `GENETICS_LEDGER_CAP = 400` at `src/farmbench/engine/livestock-cohorts.ts:75` aligned with the invariant at `src/farmbench/engine/state/invariants-advanced-systems.ts:33`).
- Purchase now consults real housing: `buyLivestock` resolves `housingId` (input or an existing herd's), computes `housingOccupancy` and calls `checkHousingCapacity` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:838-862`, imports at `:25-26`). The species cap `HERD_CAPACITY_CAPS` (`:728`) remains only as the no-structure fallback.
- `order_input` is registered and functional with `product` + `quantity` (not `productId`): seed-1 probe returned `PO-000002`, `dueDay: 2`, `inventoryLotId: L-PO-000002`, `amountCents: 17100` for 500 kg of `layer-ration`. Two orders on the same day both succeeded and a 22-day advance produced no duplicate-notice crash (CF-8 fixed by `uniqueNoticeId` at `src/farmbench/tools/registry/inputs.ts:269`).
- `checkHousingCapacity` (`src/farmbench/engine/housing.ts:334`, `HOUSING_KINDS` at `:31`, `HOUSING_FULL` at `:41`) exists and is now used by both the purchase and placement paths.

## What is broken or missing now

- Opening state has **no structures** (`state.housings` is undefined on seed 1), so both purchase and `placeChicks` fall back to the species cap tables rather than a real coop. `create_housing` exists, but an agent is not prompted to build one; `HOUSING_GUIDE_MATRIX`/`HOUSING_FULL` therefore have no practical effect on a default chicken-only run. This is the residual of CF-11: the helper is now called, but only when a structure exists.
- `buy_livestock` advertises `housing: confined` by default; the range option carries health/predation consequences, but there is no direct feed-capacity linkage at purchase time.

## Exact fixes

- Seed a default coop structure in the canonical opening scenario, or have `buyLivestock` emit an enabling hint naming `create_housing` when no structure is found (near `registry-livestock-sales.ts:838-862`), so housing headroom is a real constraint rather than a dormant branch.
- Surface `housingHeadroom` from `observe.ts#readiness` alongside the new `poultry` opportunity so the agent can plan capacity before buying.
