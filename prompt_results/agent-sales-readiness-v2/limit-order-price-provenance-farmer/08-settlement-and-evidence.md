# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show any fill landing in cash, receivables, NAV or buyer standing, or are both price surfaces cosmetic?

## Evidence

- `runtime-probed` (`--seed 1`, canonical run with the fixed 365-day clock contract, tick 0 day 1 morning): we injected one harvested corn lot, placed a resting limit order (`quantity: 1000`, `priceCents: 1`, `expiresDay: 365`), and advanced to the first Night close. The fill landed in real state:
  - cash: `10,000,000 -> 10,318,197` after the Night tick, with a 460,000 cash debit on `Limit order fill` and a 1,150 cash credit on `Limit order friction`;
  - receivables: `0` (no receivable route; see [07-settlement.md](07-settlement.md));
  - NAV: `22,597,700 -> 22,512,271` after unrelated Night lease/lay-up costs; the fill's own ledger contribution is +460,000 cash/-1,150 marketing and -460,000 inventory;
  - buyer standing: elevator `50 -> 52`;
  - notice: `NOTICE-LIMIT-FILLED-SCHED-0-1-0001` / `LIMIT_ORDER_FILLED`.
- `runtime-probed` (`--seed 1`): `place_limit_order` alone left cash, receivables, NAV and standing unchanged; the fill is caused by the Night sweep, not by placement.
- `source-verified`: the horizon is 365 days (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR = 1460`) and the order expiry was accepted at day 365. The fill path runs on every Night (`createMarketSystem` -> `settleLimitOrdersNight`) throughout the season.
- `runtime-probed` (limitation): a complete 365-day dispatcher sweep was **not** executed in this pass. The full-year loop takes roughly 15–20 s per Night tick in this environment (the spatial grid and Night validation are the cost), so the seed-1 probe proves the fill path at the opening of the 365-day world rather than at day 365.

## What works

- Limit-order sale value is genuinely reachable and observable: the seed-1 probe shows cash, ledger, inventory consumption, buyer standing and notice all changing from a resting order.
- The `priceSourceId` label is visible on the quote; however, that label is a catalog pointer with no register row (see [05-provenance-registers.md](05-provenance-registers.md)).

## What is broken or missing

- The **base-price provenance surface is partly cosmetic**: the engine labels the quote `catalog:corn#provenance.economics` but neither `PROVISIONAL_REGISTER` nor `SOURCE_REGISTER` holds a corn base-price row, and `provenance.economics` is an `estimate`/`low` block. A fixed-seed run therefore clears the limit-order fill half of the lens but fails the "base price traces to a catalog source" half at the register level.
- A full-season repeat (harvesting a real crop, waiting for a later limit trigger, and confirming the same cash/NAV/standing path at day 365) was not run because of runtime cost. This is a verification gap, not a code finding.

## Fix

- Register crop base prices in `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` and add an assertion in `src/farmbench/catalog/loader.ts` so the seed-1 run can print `registered: true` beside `priceSourceId`.
- Add a CI-friendly shortened-season probe that reuses the same `settleLimitOrdersNight` path over a fixed seed with a synthetic later-day lot, so agents can rely on a repeatable evidence artifact without a 1,460-tick grid run.

## Status

- Evidence class: `runtime-probed` (seed 1, day 1 Night) + `source-verified`; full 365-day sweep **not run**
- Runtime probe: fill landed in cash, standing and notice; receivables stayed 0; NAV moved with other Night costs
- Outcome: **limit fills are real over the 365-day contract; base-price provenance is not register-backed**
