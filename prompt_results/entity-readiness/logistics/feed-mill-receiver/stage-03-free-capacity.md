# Stage 3 - Free capacity

`remainingReceivingBu` must report the same free space the handler enforces at delivery.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Capacity is state/catalog-derived | Pass | source-verified | `receivingCapacityBu` (`logistics.ts:136-145`) over `BUYER_RECEIVING_CAPACITY_BU` (`:120-126`) |
| Farm bookings are subtracted | Pass | source-verified | `remainingReceivingBu` (`:154-169`) over `bookedDeliveryBu` (`:540-556`) |
| Competitor occupancy is subtracted | **Fail** | source-verified | The booking gate subtracts `competitorQueueBuForDay` (`:686-703`, `:1354-1387`), but `remainingReceivingBu` does not (`:154-169`) |
| Same day/year and key | Pass | source-verified | Both read `state.clock` and canonicalize (`:154-169`, `:540-556`) |
| Same band as the matrix and handler | Pass | source-verified | One `receivingCapacityBu` used at `:161`, `:688`, `:1356` |
| Full receiver is skipped rather than silently rejected | Pass at booking | source-verified | `SLOT_FULL` with `nextAvailableDay` (`:1357-1386`); ranking filters on remaining capacity (`:481-489`) |
| Remaining capacity is honest under NPC load | **No** | source-verified | With rival slots booked, `remainingReceivingBu` still reports the full farm share, so the matrix can show room where the booking gate refuses |

## Full trace

- **Public tool:** `get_elevator_matrix`, `schedule_delivery`.
- **Handler:** matrix (`:808-944`); schedule (`:1312-1407`).
- **Mutation:** none for the read; booking appends a scheduled item.
- **Night caller:** competitor-arena slot refresh and haul settlement.
- **Observation:** `remainingCapacityBu` per destination (`:912-941`).
- **Ledger effect:** none.
- **Source symbols:** `remainingReceivingBu`, `bookedDeliveryBu`, `competitorQueueBuForDay`.
- **Evidence class:** source-verified.

## Analysis

The capacity figure is single-sourced and the day/year key agrees, but the two readers disagree about who occupies the day. The booking gate treats rival elevator traffic as consuming the same physical receiving day; the matrix ignores it. For `feed_mill`, whose 6,000 bu band is shared with the competitor slot ledger, that means the advertised remaining space is optimistic exactly when a second truck needs it.

## Stage findings

- **FM-02 (Medium):** remaining capacity omits competitor occupancy.
