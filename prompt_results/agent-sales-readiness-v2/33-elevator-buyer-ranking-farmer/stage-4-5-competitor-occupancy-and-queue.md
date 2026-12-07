# Stages 4–5: Competitor occupancy and queue interaction

Occupancy feeds the queue; it does not move basis or price. Throughput feeds the ranking.

## Stage 4 — Competitor occupancy

| Field | Value |
|---|---|
| Engine | `createCompetitorSystem` (`engine/competitor-arena.ts:172`), registered via `facade.ts:317` |
| Slot authority | `elevatorSlots` (`competitor-arena.ts:110-150`) |
| Queue reader | `competitorQueueBuForDay` (`logistics.ts:289-297`) |
| Ranking input | `occupancyShare` added to `queuedBu` (`logistics.ts:494-527`) |
| Evidence class | source-verified |

The arena tick refreshes seven rolling daily slots with `bookedUnits` = capped sum of each competitor's published `contractor_capacity_pct` (`competitor-arena.ts:117-124`), and the farm's own reservations are mirrored into `farmBookedUnits` (`competitor-arena.ts:143-147`).

`rankHaulDestinations` reads the day's booked units and distributes them across buyers by distance (`logistics.ts:494-497`), lengthening `queuedBu` and therefore `queueWaitHours` and `queueIdleCostCents` in the offer (`elevator.ts:656-671`). Occupancy therefore changes **queue cost / net revenue**. It does **not** change `priceCentsPerBu`, `basisCentsPerBu` or `premiumCentsPerBu`, which come from the market quote and engine standing terms (`logistics.ts:498-517`).

So the competition channel is real but partial: rival fill pressures the queue, not the quote. The occupancy share is also a derived catalog share, not the rivals' accumulated actual deliveries.

## Stage 5 — Queue interaction

| Field | Value |
|---|---|
| Throughput helper | `elevatorQueueThroughput` (`engine/elevator.ts:577`) |
| Rank use | accepted/deferred/wait in `elevatorBuyerAlternatives` (`elevator.ts:656-688`) |
| Settlement use | `unifiedReceivingQueue` -> `elevatorQueueCost` (`logistics.ts:557-580`, `1067-1071`, `1568-1590`) |
| Evidence class | source-verified |

Throughput allocates one receiving day between the existing queue and the offered load (`elevator.ts:596-613`). It feeds rank ordering (busy buyer defers more and waits longer) and settlement (`DELIVERY_DEFERRED` when `deferredOfferedBu > 0`, `logistics.ts:1577-1590`).

Divergence: the ranking queue uses distance-scaled `occupancyShare`, while settlement `unifiedReceivingQueue` adds the full `competitorQueueBuForDay` for the chosen destination (`logistics.ts:570`). A rank and its realized queue cost can therefore disagree (finding F33-2).
