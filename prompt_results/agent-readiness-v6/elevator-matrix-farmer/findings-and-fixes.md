# Findings and fixes - elevator matrix

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F30-01 - Medium - Receiving-capacity truth is computed independently on the read and booking surfaces

- **Evidence (SV):** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (used by the matrix at lines 904-909 and by helpers at 188/478) and the inline booking check at lines 678-690 (`booked + npcBooked + bushels > capacityBu`) each combine catalog capacity, `#bookedDeliveryBu` and `#competitorQueueBuForDay`. They are separate expressions of the same quantity.
- **Impact:** a future change to one term (e.g. NPC queue or per-day capacity) can make the matrix promise capacity the booking gate refuses, or hide capacity that exists. This is the prior note's "receiving-capacity truth split across surfaces".
- **Fix:** extract one `receivingHeadroomBu(state, dest, day, yearIndex, catalog)` used by both the matrix row and the booking gate, and publish its inputs in both results.
- **Positive regression:** for any state, matrix `remainingBu` equals `capacity - booked - npc` and booking a load of exactly that size succeeds.
- **Negative regression:** booking one bushel more returns `SLOT_FULL` with the same numbers.

## F30-02 - Low - `scheduleHaulBooking` is a dead advisory helper

- **Evidence (SV):** `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` has no caller outside its definition (grep). `lat.md/marketing-channels.md#Elevator and freight` documents it as an advisory helper with no registered tool, and the live capability is `haul_load`, `schedule_delivery` or `sell_spot` with `scheduleHaul:true`.
- **Impact:** none on capability; a dead helper is drift risk.
- **Fix:** delete it or make `schedule_delivery` call it so there is one booking implementation.
- **Positive regression:** `schedule_delivery` and the helper return the same item id for the same inputs.
- **Negative regression:** removing the helper changes no tool output.

## F30-03 - Low - Queue wait is advisory while queue cost is settled inline

- **Evidence (SV):** `#elevatorQueueWaitHours`/`#elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts`) feed ticket readouts, while `unifiedReceivingQueue` (logistics.ts) computes the idle cost from farm + NPC bookings. Two queue models coexist.
- **Impact:** the agent may see a wait estimate that does not equal the priced idle cost.
- **Fix:** derive the ticket wait from `unifiedReceivingQueue`'s booked/queued bushels and throughput.
- **Positive regression:** ticket wait hours equal queued bushels / throughput.
- **Negative regression:** an empty queue reports zero wait and zero idle cost.
