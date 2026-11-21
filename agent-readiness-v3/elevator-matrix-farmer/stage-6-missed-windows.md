# Stage 6 — Missed windows

## Intended behavior

`lat.md/marketing-channels#Marketing channels#Elevator and freight` ties scale tickets and queue commitments to delivery timing; `lat.md/events-markets#Markets and risks#Markets and prices` says `createMarketSystem` applies delivery windows and `applyDeliveryWindowMisses` penalizes misses. `elevator.ts:99-123` publishes `deliveryWindowMissed` and `deliveryDaysLate`.

## What works now

- `applyDeliveryWindowMisses` runs nightly (`src/farmbench/engine/market-system.ts:186,537-594`): it finds `kind: 'delivery'` scheduled rows past their due day, lowers `counterpartyStanding[buyer]` by `deliveryWindowStandingDelta(daysLate)`, posts `DELIVERY_WINDOW_MISSED`, and removes the row so the penalty is charged once.
- `sell_spot` performs the same standing adjustment inline when `enforceDelivery` is true and the caller supplies an older `deliveryDay`, and returns `deliveryWindowMissed` / `deliveryDaysLate` / `buyerStanding` in `data` (`src/farmbench/tools/registry/markets.ts:612-655,693-695`). Probe with a delivered lot on day 2 and a day-1 window: `missed: true`, `daysLate: 1`, `standing: 64`.
- `get_market_standing` exposes the resulting number (`market-channels.ts:183-201`).

## What is broken or missing now

- **The miss does not punish the sale.** In the same probe, price stayed 460c and net revenue stayed 458,850c — identical to an on-time sale. `counterpartyStanding` is never read by `sell_spot`'s pricing (which uses `counterpartySalePriceCents` → reputation) or by `settle_elevator`; it is consumed only by livestock sales, direct channels, and forward contracts (`grep` over `counterpartyStanding` in `src/`). The documented penalty is a notice plus an inert number.
- **The booking is consumed by the haul before the miss can fire.** `haul_load` removes matching `state.scheduled` delivery rows (`logistics.ts:354-375`) and `applyDeliveryWindowMisses` only considers rows with positive quantity (`market-system.ts:541-551`). A hauled-but-unsettled lot therefore never registers a miss; only a booking the agent forgets to haul is penalized — and that penalty still has no cash effect.
- **Inline miss detection trusts caller coordinates.** `sell_spot` defaults `deliveryDay`/`deliveryYearIndex` to the current clock (`markets.ts:612-617`), so the ordinary call path reports `deliveryWindowMissed: false`; the nightly path works from real state. An agent can also pass a future date to suppress the inline flag.
- **No enabling tool or recovery hint** is attached to a missed-window notice from `applyDeliveryWindowMisses` (`market-system.ts:571-578`), so the agent sees a penalty it cannot trace or clear.

## Exact fixes

1. Make a real miss cost cash: have the nightly pass and `sell_spot` apply `reputationPriceMultiplier` (or a published penalty table) to `counterpartySalePriceCents` for that buyer, and verify the next settlement nets less. Reuse `recordDefaultReputation` or a bounded `deliveryMiss` adjustment so standing and reputation stay reconciled.
2. Keep a delivery row until settlement rather than deleting it at `haul_load`; mark it `hauled: true` and let `applyDeliveryWindowMisses` skip hauled-but-unsettled rows only after a published grace window, so "hauled then forgot to settle" is penalized too.
3. Derive the inline window from the matching `state.scheduled` delivery row instead of caller arguments, and ignore caller-supplied `deliveryDay`/`deliveryYearIndex` overrides.
4. Add `enablingTool: 'get_market_standing'` (and the next available `schedule_delivery` day) to `DELIVERY_WINDOW_MISSED` notices.
