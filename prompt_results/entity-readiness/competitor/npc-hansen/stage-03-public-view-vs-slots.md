# Stage 3 - Public view versus real slots

Verdict: **Partially functional**. Elevator bookings are real and reach both the slot gate and queue cost, but hansen's individual share is indistinguishable and the attribution is cosmetic.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Slots are seven rolling days of 5,000 bu each | source-verified | `src/farmbench/engine/competitor-arena.ts:22-23`, `:125-131` |
| Booked units are the sum of declared shares, capped at capacity | source-verified | `competitor-arena.ts:117-124`: hansen 1,750 + orchard 1,000 + prairie 2,750 + willow 500 = 6,000 -> capped 5,000 |
| Every slot therefore has 5,000/5,000 booked - 100% occupancy every day | source-verified | `competitor-arena.ts:142` |
| The per-slot `ownerId` is assigned round-robin by day index, not by that owner's units | source-verified | `competitor-arena.ts:135-147` (`ownerBookedUnits[index % ownerBookedUnits.length]`) |
| The summary splits the aggregate by declared share, contradicting the slot owner label | source-verified | `competitorArenaSummary` (`:219-235`, `bookedUnitsByOwner` with `sharePct`) |
| NPC bookings are added to the delivery-slot capacity gate | source-verified | `src/farmbench/tools/registry/logistics.ts:687-700` (`scheduleHaulBooking`), `:1355-1370` (`schedule_delivery`, tool at `:1306`); `receivingCapacityBu` (`:136-145`) with the 5,000 bu elevator band (`src/farmbench/catalog/data/grain-handling/receiving.json:4-14`) |
| Consequence: within the 7-day window the farm cannot book any elevator delivery | source-verified arithmetic | `booked + 5000 + bushels > 5000` is always true for positive bushels; days outside the window have no slot and thus no NPC booking |
| NPC bookings also lengthen the queue quote | source-verified | `logistics.ts:480-499` (`occupancyShare`), `:571` (unified queue idle cost) |
| Queue idle cost posts to the ledger on delivery | source-verified | `logistics.ts:1946-1961`
| Removing hansen would lower the aggregate to 4,250 bu; removing orchard or willow would leave it at 5,000 | source-verified arithmetic | 6,000 - 1,750 = 4,250; 6,000 - 1,000 = 5,000; 6,000 - 500 = 5,500 -> cap 5,000 |
| Farm reservations are mirrored onto the slot | source-verified | `logistics.ts:307-328`, called at `:774`, `:1399` |
| A cancelled delivery never removes the mirror | source-verified | `withFarmSlotReservation` is the only writer of `farmBookedUnits`; the slot rebuild preserves prior values (`competitor-arena.ts:143-146`) until the id leaves the window |

## Complete trace

- **Public tools**: `get_competitors` (`advanced-systems.ts:2756`), `schedule_delivery` (`logistics.ts:1306`), elevator quote/sale tools (`logistics.ts:1414` `settle_elevator`).
- **Registration/availability**: standard logistics/market entries.
- **Handler -> engine**: `competitorQueueBuForDay` (`logistics.ts:290-298`) reads `state.competitors.elevatorSlots`; `scheduleHaulBooking` refuses with `SLOT_FULL` carrying `farmBookedBu`, `npcBookedBu`, `capacityBu`.
- **Scheduler/Night caller**: arena tick refreshes slots daily.
- **Persisted state and invariants**: `SharedElevatorSlotState` (`competitor-arena.ts:110-150`); `farmBookedUnits` bounded by capacity (`:143-146`).
- **Observation/alert**: `get_competitors` summary (`advanced-systems.ts:2800-2822`), `competitorQueueBuForDay` in queue readouts.
- **Ledger/NAV settlement**: delivery queue idle cost (`logistics.ts:1946-1961`).

## Findings

- **NH-03 (High)**: the shared elevator is permanently saturated by the four NPCs. Because the catalog shares sum to 120% of a 5,000 bu band, any positive farm delivery within the rolling window is refused, and hansen's row is indistinguishable from the other three while present. The `ownerId` label rotates daily and disagrees with `bookedUnitsByOwner`. Fix: size NPC shares against one published pool (for example normalise to the arena's own capacity rather than capping), attribute each slot to an owner's actual units, and expose a per-NPC marginal occupancy. Positive regression: with the four NPCs, the farm can still book part of a day; removing hansen measurably frees 1,750 bu. Negative regression: the farm reservation still counts against capacity and no day exceeds 5,000 bu.
- **NH-08 (Low)**: a cancelled delivery leaves a phantom `farmBookedUnits` for up to seven days. Fix: decrement the mirror on cancellation (the `cancel_work_order` path). Positive regression: after cancel, the slot shows only live reservations. Negative regression: the booking gate still reads `state.scheduled`.
