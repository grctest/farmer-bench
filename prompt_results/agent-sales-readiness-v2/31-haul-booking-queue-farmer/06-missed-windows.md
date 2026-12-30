# 06 — Missed windows

**Stage question:** does `applyDeliveryWindowMisses` fire on an expired booking
and change standing?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-miss.ts`,
  `run/probe-year.ts`)

## What the design intends

`lat.md/events-markets.md#Contracts and futures` says a missed physical
delivery window costs `DELIVERY_MISS_PENALTY_CENTS_PER_BU` (8 c/bu) and docks
buyer standing once; `lat.md/marketing-channels.md#Direct channels` says an
elevator window miss lowers standing by `min(15, 5 + ceil(daysLate))`.

## What the code does

- `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:1049`) is
  called on the **night** path of `createMarketSystem`
  (`market-system.ts:573`).
- It selects `scheduled` `delivery` rows whose due day has passed
  (`deliveryWindowMissed`, `elevator.ts:105`), computes `daysLate`
  (`deliveryDaysLate`, `elevator.ts:118`), applies
  `deliveryWindowStandingDelta(daysLate)`
  (`src/farmbench/engine/direct-channels.ts:205`) to
  `extendedSystems.marketSalePaths.counterpartyStanding[buyer]`, removes the
  booking, posts `bushels × 8` cents to cash as a realized loss, and appends a
  `DELIVERY_WINDOW_MISSED` notice with `penaltyCents` and `enablingTool:
  'manage_markets'`.
- The buyer key is `item.rankedBuyerId ?? item.productId ?? 'elevator'`.
  `schedule_delivery` rows have no `rankedBuyerId`, so the key is the canonical
  `productId` (`elevator` for the shared elevator, `coop_contract` for coop).

## Runtime probe (seed 1)

`run/probe-miss.ts` scheduled 500 bu to `elevator` and 500 bu to
`coop_contract` for day 200, then ticked 8 phases to day 202 morning:

```json
{
  "remainingScheduled": [],
  "missNotices": [
    { "id": "NOTICE-DELIVERY-MISSED-0-201-DELIVERY-1",
      "message": "Delivery booking DELIVERY-1 to elevator missed its window by 1 day(s); 4000c posted to cash; 4000c realized loss",
      "penaltyCents": 4000, "enablingTool": "manage_markets" },
    { "id": "NOTICE-DELIVERY-MISSED-0-201-DELIVERY-2",
      "message": "Delivery booking DELIVERY-2 to coop_contract missed its window by 1 day(s); 4000c posted to cash; 4000c realized loss",
      "penaltyCents": 4000, "enablingTool": "manage_markets" }
  ],
  "counterpartyStanding": { "elevator": 64, "coop_contract": 64 }
}
```

`4000 c = 500 bu × 8 c/bu`; `70 → 64 = −min(15, 5 + 1)` for one day late.

`run/probe-year.ts` also expires a day-364 booking across the year boundary and
finds it removed with `coop_contract` standing 64 on year 1 day 1.

## What works

- Misses fire exactly once on the night pass, remove the booking, post a
  visible cash penalty and change the buyer's standing.
- The notice names the penalty and the enabling tool, and the standing write
  survives the year rollover.
- A booking consumed by `haul_load` is not double-counted as a miss.

## What is broken for an agent

1. **A partially hauled booking leaves the remainder to miss.** Because the
   truck carries 892 bu and a 5,000 bu booking can only be partially hauled in
   a day (`05-booking.md`), the unhauled remainder is penalised at 8 c/bu and
   docks standing — the agent is punished for booking the published 5,000 bu
   band.
2. **The penalty notice points at `manage_markets`.** `penaltyCents`/realized
   loss uses `MARKET_REALIZED_LOSS_ENABLING_TOOL`; for a haul booking the
   actionable tool is `schedule_delivery` or `haul_load`, not `manage_markets`.
3. **Elevator misses land on a standing key that buyer terms never read** (see
   `07-standing.md`), so the standing change is observable via
   `get_market_standing` but does not price the next haul.

## Fixes

- Emit the miss notice with `enablingTool: 'schedule_delivery'` (or the booking
  owner) for `delivery` rows rather than the market realized-loss tool.
- Make the shared-elevator capacity/queue realistic or let the truck fleet haul
  the booked quantity so a booking can be fulfilled before the night pass.
- Resolve the standing key through `standingKeyForBuyer` before write so
  elevator misses land on the key ranked terms read.
