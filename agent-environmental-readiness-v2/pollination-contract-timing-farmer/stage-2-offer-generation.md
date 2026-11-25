# Stage 2 — Offer generation

**Prompt requirement:** are offers generated with real timing, and from what window?

## What works

- `pollinationOffers` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:43-174`) scans the agent's fields with a `cropStand` whose crop has `pollinationSensitivity > 0` (`:84-90`). This closes the prior gap where offers followed only the nectar-season calendar.
- For each eligible stand it uses live `weatherForRunDay` + `gddForDay` to estimate the days until GDD reaches 50% and 70% of target — exactly the `stageForGdd` flowering band (`phenology.ts:277-291`) — and turns those into `startDay`/`endDay` (`:91-121`). A stand already flowering yields `settlementRisk: 'crop in bloom'`.
- Fees come from `calibratedPollinationFeeCentsPerHive()` (7750¢ midpoint) times a seeded ±10% bid on the `apiary` stream (`registry-apiary-contracts.ts:75-83`; `calibrated-livestock.ts:327-334,293`).
- When no eligible field exists, a single fallback offer covers `nectar_season_start_day..end_day` (60–240) with `settlementRisk: 'calendar bloom fallback' | 'nectar season fallback'` (`:157-173`).
- Contract-year de-duplication prevents accepting two offers for the same year (`:55-59`).

## What is broken / missing for an AI agent

- **Year-index mismatch (core gap):** `yearIndex = state.clock.day < rules.nectar_season_start_day ? current : current+1` (`:51-54`). On day 100 of year 0, a stand projected to flower on day 110 gets an offer with `yearIndex: 1` and days 110–120. Settlement requires `contract.yearIndex === completedClock.yearIndex` (`src/farmbench/engine/bees.ts:1281-1284`), so that bloom cannot be paid in year 0; in year 1 the field state is different and the window likely misses flowering. The agent can only reliably contract a current-year bloom by requesting offers on days 1–59 (before any spring crop is planted) or by pre-booking a following-year crop.
- Window days are clamped to 1..365 with `boundedDay` (`:38-40`), so a projected bloom near year end can wrap into an unusable window; the offer does not flag the wrap.
- The prompt's `nextPollinationOffer` symbol is absent (renamed private helper); no exported function to call directly.
- `settlementRisk` does not warn that an offer is for the next year, so an agent can accept a "crop in bloom" offer and still receive only the booking fee.

## How to fix

1. Derive `yearIndex` from the projected window: if `startDay` >= current day and within the current year, use the current year; only roll to `yearIndex+1` when the window genuinely falls after day 365, and translate days accordingly.
2. Reject or flag an offer whose `endDay < state.clock.day` for its year, and add `contractYearNote` to `PollinationOffer`.
3. Export `nextPollinationOffer` (or update design/prompt references) and add a test that an offer generated at day 100 for a stand flowering at day 110 settles as `delivery` in the same year when accepted and harvested at day 111.
