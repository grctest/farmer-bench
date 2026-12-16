# Stage 3 - Public view versus real slots

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `publicCompetitorRows`; `sharedCapacity` in `runner/competitors.ts` | source-verified | pass |
| Reachable | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` sums NPC-booked units per day from `state.competitors.elevatorSlots` | source-verified | pass |
| Executed | Elevator booking paths subtract NPC-booked bushels (logistics.ts call sites at the receiving/queue reads) | source-verified | pass |
| Effective | NPC occupancy genuinely reduces bookable slots; farm reservations are mirrored onto the same slot report | source-verified | pass |
| Observable | `withFarmSlotReservation` keeps farm and NPC rows in one report | source-verified | pass |
| Settled | No double-booking: one slot id per day/owner | source-verified (shape) | partial |

**Verdict.** Partial: slot removal is live at source; a same-day double-booking guard was not re-probed.
