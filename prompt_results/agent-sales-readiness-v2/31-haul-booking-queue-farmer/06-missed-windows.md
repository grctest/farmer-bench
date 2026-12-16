# Stage 6 — Missed windows

Question: does `applyDeliveryWindowMisses` fire on an expired booking and change standing?

## What works

- **source-verified** `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:1016`) scans `scheduled` delivery items with quantity and a past due window, updates `counterpartyStanding` by `deliveryWindowStandingDelta(daysLate)`, appends `NOTICE-DELIVERY-MISSED-*` per item, accrues a delivery-miss fund, and posts a realized loss.
- **source-verified** It runs on the Night path from `createMarketSystem` (`market-system.ts:552`).
- **source-verified** `deliveryWindowStandingDelta` is +2 on time, else `-min(15, 5 + ceil(daysLate))` (`src/farmbench/engine/direct-channels.ts:194-201`).
- **source-verified** The miss also raises the standing-derived `deliveryMissPenaltyCents` at the next sale (`buyer-standing.ts:111-214`).

## What is broken

- **source-verified** The standing hit lands on the *buyer* key (`item.rankedBuyerId ?? item.productId ?? 'elevator'`), so a farmer's missed delivery reduces the farmer's standing *with* that buyer; that is the intended semantics but it also means a missed window can blacklist the buyer relationship the farmer needs.
- **source-verified** A booking that is fulfilled by a haul is not removed in the same call unless the haul path stamps it; the miss detection is by due window only, so a late-but-completed haul can still be charged.

Fix: reconcile completed hauls against their bookings before the miss sweep, and cap the standing loss so one miss cannot push a buyer into the blacklist band.
