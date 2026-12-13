# Stage 3 - Contention

The agent's available contractor hours and elevator queue must visibly shrink when NPC units are booked.

## Trace

- **Exposed.** `get_competitors` reports NPC booked units, the shared contractor pool and the farm's share; `get_shared_market`/elevator tools report the receiving queue; `get_action_capacity` reports crew/machines.
- **Reachable.** Arena slots and summary are created at run open and refreshed daily, so both readouts exist from day 1.
- **Executed.** Elevator side: `competitorQueueBuForDay` sums NPC slot occupancy and the booking gates add it to farm bookings before a `SLOT_FULL` refusal (`schedule_delivery`, `book_delivery_window`), and the queue idle cost prices the combined queue. Contractor side: `shareArenaCapacity` computes `farmContractorSharePct` from base capacity plus the sum of NPC `contractor_capacity_pct`, and `get_competitors` publishes it.
- **Effective.** Elevator contention genuinely reduces the agent's bookable bushels that day. Contractor contention does **not** reach `bookContractor`: the booking path reads only the farm's own booked crew-days against the seeded market, never the NPC share.
- **Observable.** The arena summary, per-owner booked shares and `npcContractorCapacityPct` are visible; `SLOT_FULL` reports `npcBookedBu` and a next available day.
- **Settled.** No cash from contention itself; queue idle cost and refusal are consequential.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Elevator occupancy | delivery tools | `competitorQueueBuForDay` | gate refusal | `elevatorSlots` | [[src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay]] | source-verified |
| Slot gate | `schedule_delivery` | logistics handler | none on refusal | scheduled | [[src/farmbench/tools/registry/logistics.ts]] | source-verified |
| Contractor share | `get_competitors` | `shareArenaCapacity` | readout only | - | [[src/farmbench/runner/competitors.ts#shareArenaCapacity]] | source-verified |
| Contractor booking | `book_contractor` | `bookContractor` | booking | scheduled | [[src/farmbench/engine/contractor-capacity.ts#bookContractor]] | source-verified |

## Findings in this stage

- **NPC-01 (High):** NPC contractor-capacity contention is published but not applied. `shareArenaCapacity` is called by `get_competitors` and validity evidence only; `bookContractor` and `bookedCrewDaysForWeek` never receive the NPC share, so the agent can book the full seeded contractor pool regardless of NPC occupancy.

## Result

**Partially functional.** Elevator contention is real; contractor contention is report-only (NPC-01). Not runtime-probed.
