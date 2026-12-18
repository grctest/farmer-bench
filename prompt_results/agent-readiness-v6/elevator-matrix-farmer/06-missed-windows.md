# Stage 6 — Missed windows

**Verdict: Partially functional.** The Night miss path charges cash, lowers buyer delivery standing, and removes the stale booking, so a miss changes later settlement price. The advertised settlement-time per-unit penalty and several recovery details are dead or misleading.

## Evidence context

seed `1` (not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Gate matrix

| Gate | Result | Evidence / symbol |
|---|---|---|
| Exposed | Yes — `get_work_orders`, `get_notices`, `get_elevator_slots` read the scheduled delivery and notices | `foundation.ts#foundationToolEntries`, `observe.ts#observeToolEntries` |
| Reachable | Yes — any `kind: 'delivery'` scheduled item that ages past its window | `market-system.ts#applyDeliveryWindowMisses:1027-1038` |
| Executed | Yes — Night-only, after wetHolding/settleDueForwardContracts and before futures expiry | `market-system.ts:549-557` |
| Effective | Yes — cash penalty posted; `counterpartyStanding` lowered; item removed; notice enriched with penalty and enabling tool | `market-system.ts:1066-1115` |
| Observable | Partial — `DELIVERY_WINDOW_MISSED` notice with days late, cash hit, enabling tool; `ELEVATOR_QUEUE` notice repeats stale | `market-system.ts:776-791, 1057-1101` |
| Settled/durable | Partial — cash posts once; `delivery_miss:<buyer>` marker never written; year rollover uses `absoluteCropDay = yearIndex*365 + day` | `elevator.ts#absoluteCropDay:132-140` |

## Complete trace

1. **Scheduling** — `schedule_delivery`/`scheduleHaulBooking` write `kind: 'delivery'` items with `dueDay`, `dueYearIndex`, `productId = canonicalDeliveryDest(dest)`, `rankedBuyerId = dest`, `quantity`. `dueYearIndex` is the next year when `dueDay < clock.day` (`logistics.ts:654-657, 1342-1345`).
2. **Night miss detection** — `deliveryWindowMissed(dueDay, dueYearIndex, clock.day, clock.yearIndex)` uses `absoluteCropDay`, so a day-365 window rolling into year 1 is compared correctly (`elevator.ts:143-153`). Only items with positive quantity and a strictly later current absolute day are missed.
3. **Penalty and standing** — `penaltyCents = Σ quantity × DELIVERY_MISS_PENALTY_CENTS_PER_BU (8c)` (`market-system.ts:1067-1072`), posted via `postMarketRealizedLoss(..., 'delivery', ..., 'cash')` (1073-1079). Each buyer's `counterpartyStanding` is clamped down by `deliveryWindowStandingDelta(daysLate)` (1053-1056), which feeds `getBuyerStanding.score` → later settlement price. Missing items are filtered out of `state.scheduled` (1106).
4. **Notice** — one `NOTICE-DELIVERY-MISSED-<year>-<day>-<id>` per missed item, with `daysLate`, `penaltyCents`, `realizedLossCents`, and `enablingTool = MARKET_REALIZED_LOSS_ENABLING_TOOL` (1057-1101).
5. **Recovery paths** — `schedule_delivery` can rebbook a later day; `haul_load` consumes only the covering same-day booking; `cancel_work_order`/`activate_work_order` recover a proposed haul. Rejection codes:
   - `SLOT_REQUIRED` (`logistics.ts:1075-1087`) — haul has no covering booking; names `dest`, `bushels`, `booked`, reason.
   - `NOT_AT_ELEVATOR` (`logistics.ts:1508-1532`) — settle before haul; includes `enablingTool: haul_load`, `nextTool: activate_work_order`, and pending-work-order status/queue position.
   - `DELIVERY_REQUIRED` (`markets-tool-sell-spot.ts:348-360`; also `logistics.ts:639-648`) — spot sale needs delivery or `scheduleHaul=true`; names `enablingTool: haul_load`.
   - `DELIVERY_DEFERRED` (`logistics.ts:1621-1635`) — queue cannot accept the load; returns `deferredBu`, `queuedBu`, `queueWaitHours` but **no `enablingTool`**, so recovery is not actionable (Low).
   - `SLOT_FULL` (`logistics.ts:1365-1378`) — nextAvailableDay is unreliable because slots are refilled daily (C3).
6. **Year boundary** — `absoluteCropDay` compares `yearIndex*365 + day`; `elevatorSettlementTicketId` includes `yearIndex`; scheduled `dueYearIndex` is persisted. A delivery missed on day 365 and hauled on day 1 of year 1 is correctly flagged late.

## Source-derived defects

- **M5** — `delivery_miss:<buyer>` funds marker has no writer; `getBuyerStanding.deliveryMissPenaltyCents` and the `settledLotPriceCents` per-unit penalty are always 0. The Night cash penalty is real, but the advertised settlement-time penalty is dead and the clear at `logistics.ts:2043-2045` is a no-op.
- **L8** — `ELEVATOR_QUEUE` notice is emitted every Night once `elevator.tickets > 0` (`market-system.ts:776-791`), even with no live queue; it consumes the bounded notice budget.
- **L9** — `DELIVERY_DEFERRED` has no `enablingTool` or alternative action; the agent sees a deferred quantity but no next step.
- **M10** — `nextAvailableDay` from `SLOT_FULL` searches days with no slot record as "available", but the rolling arena recreates them at 5,000 booked (C3). Recovery advice is misleading.

## Resolved since prior audit

- A missed window now changes later settlement price through `counterpartyStanding` → `getBuyerStanding.score` → `settledLotPriceCents` (V30-01 seam). The prior "notice-only" concern is resolved for the price channel.
- `DELIVERY_REQUIRED`, `SLOT_REQUIRED`, `NOT_AT_ELEVATOR`, and `OUT_OF_HOURS` are specific and non-destructive; only `DELIVERY_DEFERRED` lacks an actionable next tool.
