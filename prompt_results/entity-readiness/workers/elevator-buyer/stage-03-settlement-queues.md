# Stage 03 - Settlement, queues and parity (stages 6, 9, 10)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Payroll analogue: receipt, payment and settlement

**Verdict: fully functional.**

- `buildSettlementTicket` (`engine/elevator.ts:929-1100`) is the single line-item
  receipt: gross, certification premium, moisture shrink, drying, grade
  discount, cracked/mixing/mycotoxin/inspection dockage, queue idle, handling
  and freight; the net is the sum of named lines with no separately rounded
  total.
- `settle_elevator` builds the ticket from engine truth and reconciles
  `ticket.netCents` against the cash actually posted before persisting;
  a variance returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state
  (`registry/logistics.ts:2030-2060`).
- Payment is a `sellSpotLot` cash posting (`postLedgerEntry`) plus the
  separate dockage/queue postings; the ticket id is state-derived
  (`elevatorSettlementTicketId`, `elevator.ts:1221`) and persisted by
  `persistElevatorSettlement` (`:1243`), so an echoed `ticketId` or the same lot
  returns `ALREADY_SETTLED` before any second posting
  (`registry/logistics.ts:1448-1470`).
- `scoreFarmRun` reads the same ledger balances; elevator settlement cash and
  receivables are ledger-backed (`engine/scoring.ts` NAV fold).
- The 3 c/bu `ELEVATOR_HANDLING_CENTS_PER_BU` (`elevator.ts:54`) is live: it is
  charged once on haul completion through `haulHandlingFeeCents`
  (`engine/crop-haul.ts:103-105,563-575`) into `storage`/`cash`. It is not
  repeated on the settlement ticket for hauled grain.

## Stage 9 - Specific duties: haul booking queues and contested slots

**Verdict: partially functional (queue is real but coarse).**

- Booking is a real capacity queue: farm bookings + NPC arena occupancy +
  requested bushels are checked against the receiving band, with `SLOT_FULL`
  and a computed `nextAvailableDay` (`registry/logistics.ts:1355-1400`).
- NPC farms compete for the same slots through `competitorQueueBuForDay`
  (`logistics.ts:290-298`) reading `state.competitors.elevatorSlots`.
- A booked haul has an actionable activation path: `haul_load` creates a work
  order and consumes the booking only after work-order creation succeeds
  (`logistics.ts:1155-1185`), and `activate_work_order`/queue state is exposed.
- Queue position/deadlines are observable: `get_elevator_slots`,
  `get_elevator_matrix` (`queueWaitHours`, `queueIdleCostCents`,
  `farmBookedBu`, `npcBookedBu`, `queuedBu`), and delivery-miss alerts
  (`engine/observe-alerts.ts:3054-3062`).
- Coarse part: each of the seven arena days carries the same aggregate NPC
  `bookedUnits` (`competitor-arena.ts:110-160`), so queue depth is not
  day-specific, and the two slot reads disagree on `availableUnits`
  (`foundation.ts:994-1010` vs `observe-views.ts:1515-1519`). ELEV-L2.

## Stage 10 - Interaction with the co-op, neighbours and grading

**Verdict: fully functional.**

- `settle_elevator` grades every destination with the same lot truth:
  `settledLotPriceCents` from the persisted lot, `effectiveGradeForLot`,
  moisture shrink and dockage (`registry/logistics.ts:1750-1830`). The co-op
  path (`deliver_to_coop`, `registry/community.ts:663-735`) uses the same
  `spotQuoteForLot` and `buildSettlementTicket`, so no outlet honours a
  caller-supplied premium.
- Neighbour/NPC deliveries use the same receipt and grading code; the
  `rankHaulDestinations` premium rides catalog channel terms only
  (`logistics.ts:443-530`).
- Buyer standing cannot bypass quality gates: the standing block runs before
  sale, and `assertLotSaleable`/lien run after it regardless of score
  (`logistics.ts:1481-1502,1593-1605`).
- One divergence: the co-op channel publishes 4,000 units/day for
  `deliver_to_coop` while receiving.json publishes 6,000 for booked hauls
  (`catalog/data/markets/markets.json:43-63` vs
  `catalog/data/grain-handling/receiving.json:16-18`). Recorded in the co-op
  audit as COOP-M3; noted here for parity.

## Evidence matrix

| Stage | Public surface | Handler | Engine mutation | Persisted state | Observation | Ledger/NAV | Evidence |
|---|---|---|---|---|---|---|---|
| 6 | `settle_elevator` | `logistics.ts:1420` | cash post, inventory consume | `state.elevator.settlements` | matrix, standing | `postLedgerEntry`, scoring NAV | source-verified |
| 9 | `schedule_delivery`, `haul_load`, `get_elevator_slots` | `logistics.ts:1310,960` | arena slot + work order | `scheduled`, `competitors.elevatorSlots` | slots/matrix/alerts | freight + handling postings | source-verified |
| 10 | `settle_elevator`, `deliver_to_coop` | `logistics.ts:1420`; `community.ts:505` | shared grade/shrink/dockage | settlement receipts | ticket lines | same ledger | source-verified |
