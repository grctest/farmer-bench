# Stage 4 - Choice

The agent must still be able to route around contention using a documented enabling tool rather than being permanently blocked.

## Trace

- **Exposed.** Delivery/window tools (`schedule_delivery`, `book_delivery_window`, `schedule_pickup`), contractor market readouts (`get_contractor_market`), machine transport, and alternative buyers.
- **Reachable.** A `SLOT_FULL` refusal names `nextAvailableDay` when a later day has room; the contractor refusal names `nextAvailableWeek`; both are returned without mutating state.
- **Executed.** The agent can book a later elevator day, use a different destination with remaining capacity, hire a contractor in another week, or do the work with its own fleet. Refusals are non-destructive.
- **Effective.** The alternative consumes the same persisted capacity, so it is not a bypass: booking another day or destination is re-checked against farm + NPC occupancy.
- **Observable.** Refusal data includes booked/npc/capacity and next available slot/week; enabling tools are named.
- **Settled.** Only the successful booking posts.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Next day hint | `schedule_delivery` | logistics handler | none on refusal | - | [[src/farmbench/tools/registry/logistics.ts]] | source-verified |
| Next week hint | `book_contractor` | `nextAvailableWeekForService` | none on refusal | - | [[src/farmbench/tools/registry/machinery/hire-contractor.ts]] | source-verified |
| Alternative buyer | elevator matrix | `elevatorBuyerOffers` | - | - | [[src/farmbench/tools/registry/logistics.ts]] | source-verified |
| Own fleet | work orders | scheduler | binding | work orders | [[src/farmbench/engine/scheduler/index.ts]] | source-verified |

## Result

**Fully functional.** Contention is recoverable through documented alternatives with actionable hints. Not runtime-probed.
