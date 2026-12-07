# Stages 4–5: ranking and settlement

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified**.

## Stage 4 — Ranking

| Item | Detail | Source (file:line) |
|---|---|---|
| ranker | `rankHaulDestinations` | `logistics.ts:442-536` |
| channel source | `context.catalog.markets.channels` | `logistics.ts:480-488` |
| channel ids | spot_elevator, coop_contract, direct_local, direct_csa, florist_direct, flower_cull, oil_crush, food_hub, cover_mix_service | `catalog/data/markets/markets.json` |
| distance | `HAUL_DISTANCE_KM.feed_mill = 24` and `haulDistanceKm` | `logistics.ts:197-227` |
| net revenue | `elevatorBuyerAlternatives(...)` | `logistics.ts:530-535` |
| matrix tool | `get_elevator_matrix` | `logistics.ts:796-930` |

## Stage 5 — Settlement

| Item | Detail | Source (file:line) |
|---|---|---|
| booking | `schedule_delivery` appends one scheduled delivery, SLOT_FULL gate | `logistics.ts:1262-1365` |
| haul | `haul_load` requires same-day booking, consumes it once after work-order success, posts freight once | `logistics.ts:939-1257` (booking check `1038-1056`; consume `1113-1133`; freight `1194-1220`) |
| ticket | `buildSettlementTicket` | `engine/elevator.ts:916`; `logistics.ts:1930-1943` |
| idempotency | derived `ticketId` + supplied `ticketId` replay guard → `ALREADY_SETTLED` | `logistics.ts:1399-1429`; `elevator.ts:1252` |
| reconcile | ticket net vs posted cash; fail closed | `logistics.ts:1944-1967` |
| persist | `persistElevatorSettlement` once | `logistics.ts:1968-1975` |
| NAV | inventory lot counted until consumed at settlement | `engine/scoring.ts:565-566,777` |

Trace: a haul requires a booking covering the bushels, consumes exactly those bushels from the booked queue only after the work order is created, and posts freight once. Settlement is guarded by a state-derived replay key and a ticket/cash reconciliation before it persists. A stale booking reserves capacity only for its `dueDay`/`dueYearIndex` (the booked sum filters on both), so it cannot reserve twice on a later day.

## Gap L-03 (High) · `feed_mill` is not a rankable buyer
`feed_mill` has a receiving band (`receiving.json:24-28`) and a distance (`logistics.ts:202`), but it
is not in `markets.channels`. Therefore:
- `rankHaulDestinations` (`:480-488`) never yields a `feed_mill` offer; the net-revenue ranking can
  never route a truck there.
- `get_elevator_matrix` ranked `destinations` omits it, while `receivingDestinations` lists it
  (`:901-904,907-925`).
- requesting `dest: 'feed_mill'` is silently replaced by `ranked[0]` for the chosen display while
  `rankingBypassed` is set true (`:847-851`).

Explicit `dest: 'feed_mill'` in `schedule_delivery`/`haul_load`/`settle_elevator` still works, so the
entity is reachable only by naming it, never by ranking or discovery. That is the core of the
prompt's question and is a materially misleading capability gap.

## Gap L-04 (Low) · Capacity lookup uses buyer id, not canonical key
`receivingCapacityBu` is keyed by `receiving_key` (`:119-125,135-144`), but ranking/matrix call it
through `remainingReceivingBu` with `channel.id`/`offer.buyerId` (`:486,920-924`).
`canonicalDeliveryDest` exists precisely because the two may diverge (`:229-245`); today they are
identical, so the bug is latent and every unknown id would silently fall back to the 5,000 bu
elevator band (`:143`).

## Gap L-05 (Low) · Delivery slots ignore the destination
`deliverySlotsForDest` chooses `coop_contract` or `spot_elevator` and ignores any other `dest`
(`:247-258`), so `feed_mill` inherits the spot-elevator morning/afternoon slots instead of its own
receiving schedule.

**Stages 4–5 verdict: 5 mostly functional; 4 partially functional (L-03, with L-04/L-05).**
