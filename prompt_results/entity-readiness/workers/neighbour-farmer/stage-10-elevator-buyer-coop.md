# Stage 10 - Interaction with the elevator, buyer and co-op

Stage verdict: **Fully functional** technically.

NPC competition affects shared elevator slots and queue length; the neighbour's crops compete in the same channels through the market state; and the neighbour does not bypass the player's grade, dockage or moisture gates.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Contested slots | [[src/farmbench/engine/competitor-arena.ts]] slots with NPC `bookedUnits`; `competitorQueueBuForDay` feeds the receiving queue (registry/logistics.ts:290-303, 555-580).
| Slot refusal | `SLOT_FULL` with `nextAvailableDay` (registry/logistics.ts:1340-1400).
| Same channels | Neighbour grain sales use `spotQuoteForLot` and the market channel quotes (registry/community.ts:985-1000), the same grade/dockage/moisture path as the player's sales.
| Settlement ticket | [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] prices from persisted lot quality (elevator.ts:1300-1420).
| No bypass | `neighbourSaleBlock` runs the same lot safety and sale gates before a neighbour sale (registry/community.ts:1000-1020).

## Findings

None.
