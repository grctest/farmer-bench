# Stage 1 — Orientation

Before committing a bunch lot the agent needs to see the florist headline premium, standing, remaining daily bunch capacity, accepted grades, labour per bunch and any certification gate. Today the read tools work generically but publish no flower-specific row.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:2280`) publishes `sales.saleableLots` with `lotId`, `cropId`, `quantity`, `unit`, `grade`, `spotQuoteCentsPerUnit`, `spotQuoteSource`, `buyerStandingMultiplier`, `traceable` and `enablingTool: 'sell_spot'` (`src/farmbench/engine/observe-views.ts:584-664`, quote from `spotQuoteForLot` at `:631` and `markets.ts:598-660`). Sell-side levers are protected from crowding out (`observe.ts:59-81`, emitted at `:2424-2438`).
- `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:261-309`) publishes `price_premium_pct`, `daily_capacity_units`, `labour_minutes_per_unit`, `requires_certification`, `soldToday`, `remainingCapacity` and `enablingTool: 'sell_direct'` (`:299-307`) from catalog rows (`:274`).
- `get_market_standing` (`market-channels.ts:266-285`) publishes `counterpartyStanding` and `directSales` per channel; `get_specialty_terms` (`markets-specialty.ts:738`) exposes programme rows.
- Cut-flower lots would be ordinary inventory lots, so a flower lot with a stored `grade` would be visible in the `grade` field at `observe-views.ts:638`.

## What is broken or missing for an AI agent

- **No florist channel is readable.** `get_market_channels` filters catalog rows (`quotes.ts:274,278-281`); `markets.json:4-115` lists only `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa` and `food_hub`. A `cropId` of `sunflower_flowers` returns an empty row set.
- No headline premium, daily bunch capacity, labour-minutes-per-bunch or accepted-grade list exists for cut flowers. The only premium/capacity/labour literals are for grain channels (`markets.json:46-47,80-82,106-109`).
- No `bunch` unit is canonical (`core/units.ts:13-19` lists area/mass/volume/temperature/GDD only), so an agent cannot express "bunches" as a quantity.
- No florist grade band is published: `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) has `A/B/C`, `immature`, `chilled`, `rotted` and grain/carcass grades but no `florist_a/b/c/cull`.
- `buildObservation` publishes a generic `spotQuoteCentsPerUnit` from the elevator buyer (`observe-views.ts:593-612`); there is no pre-sale direct-channel quote combining bunch premium, standing and capacity.

## How to fix

1. Add a `channel_type: 'direct'` florist row to `catalog/data/markets/markets.json` with `crop_ids: ['sunflower_flowers']`, an accepted-grade list, bunch-denominated `daily_capacity_units`, `labour_minutes_per_unit` and a `price_premium_pct`.
2. Add `bunch` to `CANONICAL_UNITS` (`core/units.ts:13-19`) and a `sunflower_flowers` catalog crop with a `bunch` base price and provenance.
3. Extend `get_market_channels` (`quotes.ts:299-307`) with `acceptedGrades`, `unit` and a projected standing-scaled bunch quote sourced from `directSalePriceCents` (`direct-channels.ts:33`).

## Evidence

- `src/farmbench/engine/observe.ts:2280,2424-2439`; `engine/observe-views.ts:584-664`; `tools/registry/quotes.ts:261-309`; `catalog/data/markets/markets.json:4-115`; `core/units.ts:13-19`; `engine/grade-discounts.ts:19-56`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (root `README.md:44`), then `invokeTool('get_market_channels', { cropId: 'sunflower_flowers' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted observation is an empty channel row. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
