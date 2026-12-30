# 05 — Queue interaction: does `elevatorQueueThroughput` feed into the ranking of a busy vs idle buyer?

## Verdict

**Yes in the ranking, but the ranked queue is not the queue that is actually charged.** `elevatorQueueThroughput` allocates one receiving day between the existing queue and the new load; `elevatorBuyerAlternatives` subtracts `queueIdleCostCents` from net revenue, so an oversubscribed buyer loses rank/funds. However `rankHaulDestinations` and the haul/settlement path treat the NPC queue differently, so the quoted net revenue can disagree with realised cash.

- Evidence class: `runtime-probed` (`run/probe-queue.out.json`); `source-verified` for the two queue paths.

## Mechanics

`src/farmbench/engine/elevator.ts#elevatorQueueThroughput` (line 534):

```ts
const unloadingCapacityBu = unloadingRateBuPerHour * operatingHoursPerDay; // 500 * 10 = 5,000
const processedQueueBu = Math.min(queuedBu, unloadingCapacityBu);
const acceptedOfferedBu = Math.min(offeredBu, unloadingCapacityBu - processedQueueBu);
const remainingQueueBu = queuedBu - processedQueueBu;
queueWaitHours = remainingQueueBu / unloadingRateBuPerHour;
```

`elevatorBuyerAlternatives` (line 574) runs it per buyer and subtracts `queueIdleCostCents(wait)` from net revenue; `elevatorQueueCost` (line 129) and `elevatorQueueWaitHours` (line 518) expose the same numbers.

## Runtime evidence — busy vs idle buyer

`probe-queue.out.json`: a 5,000 bu delivery booked to `coop_contract`, 500 bu offered:

| Scenario | coop `queueWaitHours` | coop `queueIdleCostCents` | coop `netRevenueCents` |
|---|---|---|---|
| NPC queue 4,000 bu | 6.486 | 29,187 | 204,536 |
| NPC idle (0 bu) | 0 | 0 | 233,723 |

So the busy-buyer penalty is real: 6.486 h of truck idle at 4,500 c/h = 29,187c, enough to drop `coop_contract` below `spot_elevator` in some price regimes.

## Two mismatches

1. **Rank distance-discounts the NPC queue; haul/settlement charges it flat.**
   - `rankHaulDestinations` (`logistics.ts:519`) computes `occupancyShare = competitorBu / (1 + distanceKm / 18)` and adds it to that buyer's `queuedBu` before calling `elevatorBuyerAlternatives`.
   - `unifiedReceivingQueue` (`logistics.ts:598`) calls `competitorQueueBuForDay(state, day)` **without a dest** (line 610) and adds the full 4,000 bu to the queue.
   - Probe: ranked coop `queueWaitHours: 6.486` / `queueIdleCostCents: 29,187` vs `haul_load` actual `queueWaitHours: 7` / `queueIdleCents: 31,500` (difference 2,313c; `queuedBu: 8500`).

2. **The NPC queue is applied to buyers that are not on the shared elevator.**
   - `competitorQueueBuForDay(state, day, dest)` returns 0 unless `dest` is `elevator`/`spot_elevator`.
   - But ranking line 519 and `unifiedReceivingQueue` line 610 both omit `dest`, so `coop_contract`/`direct_csa`/`food_hub` are charged the shared elevator backlog in the ranking even though `remainingReceivingBu` (`logistics.ts:160`) correctly scopes by dest.

This is the structural reason `rankedNetRevenueCents` in `settle_elevator` (262,749) and the actual cash (249,500) disagree — on top of the book-value cap in `07-realized-buyer.md`.

## Fix

- In `rankHaulDestinations`, call `competitorQueueBuForDay(state, state.clock.day, channel.id)` (not the unscoped call) so non-elevator buyers never inherit the shared elevator queue.
- Replace the bespoke `occupancyShare` calculation with the same `unifiedElevatorQueueBu` / `elevatorQueueCost` helper the haul and settlement paths use, so the ranking's `queueWaitHours`/`queueIdleCostCents` and `netRevenueCents` are byte-identical to what `haul_load` and `settle_elevator` charge.
- Add a probe assertion that ranked `netRevenueCents` (minus freight already paid at haul) equals `settle_elevator.netRevenueCents`.
