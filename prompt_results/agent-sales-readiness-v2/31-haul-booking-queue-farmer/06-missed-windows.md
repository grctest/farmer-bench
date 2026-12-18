# Stage 6 — Missed windows

**Question:** does `applyDeliveryWindowMisses` fire on an expired booking and change standing?

**Docs:** `lat.md/events-markets.md#Contracts and futures`, `lat.md/marketing-channels.md#Direct channels`, `lat.md/scoring.md#Settlement trust boundaries`.

## What works

- **source-verified** `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` is called from `createMarketSystem` inside the `clock.phase === 'night'` branch (line 552), so it runs on the real Night path every day. It selects `kind: 'delivery'` items with `deliveryWindowMissed(...)`, removes them, posts one `losses`/`cash` entry per miss via `postMarketRealizedLoss` at `DELIVERY_MISS_PENALTY_CENTS_PER_BU` (8c/bu), lowers `counterpartyStanding[buyer]` by `deliveryWindowStandingDelta(daysLate)` (clamped 0..100), and emits one stable `DELIVERY_WINDOW_MISSED` notice with the bushels, posted cents and enabling tool.
- **source-verified** `src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta` is shared: `0` days late → `+2`; otherwise `-min(15, 5 + ceil(daysLate))`. It is also used by `src/farmbench/tools/registry/community.ts` for co-op deliveries and (in a dead branch, see below) by `sell_spot`.
- **probe-verified (P3)** Seed 1: after booking 2,400 bu to the processor and hauling 800, the leftover 1,600-bu booking expired. At the next day the notice read `Delivery booking DELIVERY-1 to processor missed its window by 1 day(s); 12800c posted to cash; 12800c realized loss`, cash fell, and `counterpartyStanding.processor` became 64 (70 − 6). The booking was gone from `scheduled`.

## What is broken or missing

- **source-verified** The two booking paths disagree. `haul_load` consumes the booking in the same call that creates the work order, so a haul that arrives days late is never a miss; `sell_spot scheduleHaul` leaves the booking until `applyHaulWorkOrder` completes, so a slow haul can be charged a miss (and the booking removed) while the grain is still en route. The completion hook then finds no booking to remove because the Night pass already did.
- **source-verified** There is no pre-deadline alert for the farm's own delivery bookings. `src/farmbench/engine/observe-alerts.ts#namedDeadlines` covers contract and specialty deliveries, and `scheduledDeadline` is used by other notice families; a `kind: 'delivery'` item only appears in `dueYesterday` after the day has passed. An agent cannot see "your booking is due today" on the deadline wall.
- **probe-verified (P6) / source-verified** A first miss *improves* the blended buyer score. `applyDeliveryWindowMisses` starts standing at `standing[buyer] ?? 70` (market-system.ts line 1053), but `getBuyerStanding` with no delivery record returns the reputation score alone (default 50). After one miss at 64 the blend is `round((50 + 64)/2) = 57`: price multiplier 1.007 and terms 1.014, both better than the pre-miss 1.0. It takes four misses (70 → 46) to go below neutral 50.
- **source-verified** On-time delivery never earns the `+2`: a successful elevator haul removes the booking and no path calls `deliveryWindowStandingDelta(0)`. The `+2` branch is only reachable from the co-op delivery tool.
- **source-verified** `sell_spot`'s missed-window standing block is unreachable: it computes `deliveryWindowMissed(dueDay = clock.day, ..., clock.day, ...)` (always false) and then adjusts standing. Only the Night pass and the co-op tool actually move standing.
- **source-verified** A miss is charged on the unhauled remainder even when part of the booking was hauled (P3: 800 of 2,400 arrived; the remaining 1,600 was penalized at 8c/bu), and the agent gets no same-day chance to rebook or reduce the booking.

## Fix

1. Give a delivery booking one lifecycle shared by both paths: stamp `dueDay` on the haul order, consume the booking on verified arrival for both, and exempt a haul that is in progress from the miss sweep.
2. Publish a `delivery_due` deadline/alert (with `schedule_delivery`/`haul_load` as enabling tools) for every live booking before the Night sweep.
3. Seed miss standing at the same neutral baseline the standing read uses (50), or make the read treat a missing delivery record as the same 70; then one miss cannot raise the score.
4. Award the on-time `+2` at verified arrival, or delete the claim from the docs.
5. Remove or fix the dead `sell_spot` miss branch.
