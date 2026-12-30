# Fill engine

## Scope

Does `settleLimitOrdersNight` fill a resting limit order against the daily close with real cash?

## Evidence

- `source-verified`: `src/farmbench/engine/market-system.ts#createMarketSystem` calls `settleLimitOrdersNight(next, clock, grainHandling)` only inside its `clock.phase === 'night'` block. `settleLimitOrdersNight` is the only live caller chain for the `limit_order` scheduled rows; there is no intraday fill path.
- `source-verified`: the fill derives `quoteCents` from `spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator)`, caps quantity at the unreserved quantity and the order's own quantity, and delegates to `sellSpotLot(..., 'cash', false, true)`. The last flag marks the price as state-derived; the caller's `amountCents` is only a crossing threshold (`quoteCents >= limitCents`).
- `source-verified`: `limitOrderFillHandling` applies the same bushel-only, grade-hold/quarantine, shelf-life, byproduct, lien, specialty identity and finished-good gates as daytime outlets; a named lot cannot be substituted and an unnamed order must name a product; replayed Night settlement keys notices by order ID so a second tick cannot double-fill.
- `runtime-probed` (`--seed 1`, corn lot at 460c): a resting 1c limit order for 1,000 bu filled at the Night close at 460c, producing notice `NOTICE-LIMIT-FILLED-SCHED-0-1-0001` with "filled 1000 corn paid at the authoritative spot quote 460c (limit 1c)" and removing the lot.
- `source-verified` against `lat.md/events-markets.md#Markets and risks` ("limit fills ... are night-only work") and `lat.md/marketing-channels.md#Resting limit orders` ("evaluated once at the Night close, never an intraday fill").

## What works

- The fill engine is live, wired at Night, and settles against the engine quote rather than the caller threshold.
- Quantity caps, partial-fill remainder handling, expiry, lien/quality gates and per-order notices are implemented.
- The fill produces real inventory consumption and real ledger cash (see [07-settlement.md](07-settlement.md)).

## What is broken or missing

- `lat.md` and the prompt mention limit and stop orders, but only limit orders exist. There is no stop-order tool, trigger field, or fill branch.
- The scripted `limit_order_fill` scenario does not currently exercise this path (see [02-order-placement.md](02-order-placement.md)); a future regression could silently remove the only fill test while the engine suite stays green.
- The engine only provides a close-time fill; an agent expecting intraday execution from the name "limit order" will see nothing until Night. The documentation says this clearly, but the observation badge (`crossing: true`) can make it look executable immediately.

## Fix

- Keep the Night-only contract; add an explicit `fillsAt: 'night_close'` field beside `crossing` in `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`'s `parkedOrders` rows so the badge cannot be misread as an immediate fill.
- Repair the scripted scenario and add a regression test that asserts one fill produces a cash ledger posting and a `NOTICE-LIMIT-FILLED-*` notice.
- If stop orders remain in scope, add `place_stop_order` with the same scheduled row and a stop-trigger branch in `settleLimitOrdersNight`; otherwise remove "stop" from the sales prompt.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: seed 1 limit order filled at 460c at Night close
- Outcome: **live and functional for limit orders; stop surface absent**
