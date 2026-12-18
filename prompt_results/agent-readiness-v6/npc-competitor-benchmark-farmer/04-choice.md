# Stage 4 — Choice

**Question.** When a slot is taken, can the agent route around contention with a
documented enabling tool rather than being permanently blocked, and is the
readout truthful about which buyer still has room?

**Verdict: PARTIAL.** A route-around exists (co-op / other receivers discovered via
`get_elevator_matrix` and `get_elevator_slots`, plus `get_competitors`), but the
per-buyer remaining-capacity readout omits the NPC occupancy the gate enforces
(NPC-02) and the arena is statically saturated (F109-05).

## Evidence matrix

| Gate | Status | Evidence | Class |
| --- | --- | --- | --- |
| Exposed — enabling tools registered | **Pass** | `get_elevator_matrix` (`logistics.ts:792–799`), `get_elevator_slots` (`foundation.ts:241–248`), `get_competitors` (`advanced-systems.ts:2937–2947`), `get_contractor_market`, `hire_contractor`, `schedule_delivery`, `haul_load`, `sell_spot` all registered in `TOOL_REGISTRY` (`tools/registry.ts:844–905`) and agent-admitted (962–970). | source-verified |
| Reachable / executed — alternative actually exists | **Pass** | `schedule_delivery` refuses with `SLOT_FULL` when `booked + npcBooked + bushels > capacityBu` (logistics.ts:679–692). With NPC occupancy 5000, `elevator`/`spot_elevator` (5000 cap) and `food_hub` (4000) and `direct_csa` (2000) have zero free room; `coop_contract` (6000), `processor` (8000) and `feed_mill` (6000) still have room. `rankHaulDestinations` (logistics.ts:434–528) ranks those alternatives and `get_elevator_matrix.destinations` (914–932) exposes each with `netRevenueCents`, `queueWaitHours`, `remainingCapacityBu`. | source-verified / committed-artifact (receiving.json) |
| Observable and recoverable — alert/hint | **Pass** | `observe-alerts.ts#elevator alerts` (3268–3282) tells the agent to call `get_elevator_slots`; `get_elevator_matrix` reports `npcBookedBu`, `queuedBu`, `receivingDestinations` and per-destination `remainingCapacityBu`; the `OUT_OF_HOURS` delivery result names `enablingTool:'schedule_delivery'` (logistics.ts:665–674). | source-verified |
| Truthful buyer capacity readout | **FAIL** | `logistics.ts#remainingReceivingBu` (151–166) subtracts only `bookedDeliveryBu` (farm bookings), **not** `competitorQueueBuForDay`; `#receivingDestinationCapacities` (174–189) and `get_elevator_matrix.destinations[].remainingCapacityBu` (927–931) inherit the omission. The same matrix reports `npcBookedBu:5000` at top level (901). So it will show `elevator.remainingCapacityBu = 5000` while `schedule_delivery` returns `SLOT_FULL`. This is NPC-02. | source-verified |
| Enabling alternative for contractor contention | **Partial** | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` (contractor-capacity.ts:430–435) and `hire_contractor` points to `get_contractor_market` (726–732), but neither mentions arena occupancy because it is not applied (F109-01). | source-verified |
| Settled / durable | **Pass (with caveat)** | The route-around writes a `delivery` item into `state.scheduled` and a `farmBookedUnits` increment on the chosen slot (logistics.ts:717–735, 300–321); the increment has no release path (F109-06). | source-verified |

## Complete operational trace

| Element | Detail | Class |
| --- | --- | --- |
| Public tool / action | `get_elevator_matrix` (rank + capacity readout), `get_elevator_slots` (slot detail), `schedule_delivery` / `haul_load` / `sell_spot{scheduleHaul:true}` (book the alternative), `get_competitors` (relative rank + shared capacity), `get_contractor_market` / `hire_contractor` (contractor alternative). | source-verified |
| Exact schema / registration / availability | `get_elevator_matrix`: **no declared `inputSchema`** → fallback keys `dest`/`destination`/`lotId`/`lot_id`/`productId`/`product_id`/`quantityBu`/`quantity_bu` from `tools/input-schema-fallbacks.json`, canonicalised in `registry.ts#TOOL_REGISTRY` (844–905); `phase:'*'`, `readOnly:true`. `get_elevator_slots`: `day`/`dayIndex` accepted at `foundation.ts:1263–1269`. `schedule_delivery` / `haul_load`: `logistics.ts:943+`; `hire_contractor` hidden when `externalLaborAllowed(state)` is false (`registry.ts:1071–1073`). No competitor-prerequisite gate hides the read tools. | source-verified |
| Handler | `getElevatorMatrixTool.invoke` (logistics.ts:799–935): `rankHaulDestinations` → `unifiedReceivingQueue` → `buildSettlementTicket`; `scheduleDeliveryTool` (676–735) enforces the capacity gate before `createOperationWorkOrder`. | source-verified |
| Engine mutation | Only on booking: `state.scheduled` gains a `delivery` work order and the target slot's `farmBookedUnits` increases; refusal paths are pure. | source-verified |
| Scheduler / Night caller | Gate is synchronous in the tool handler; no Night system mutates the receiving key. `lat.md/marketing-channels.md#Elevator and freight` line 77 names `scheduleHaulBooking` as advisory with no registered tool and lists the live capabilities — consistent with current source. | source-verified / committed-artifact (doc) |
| Persisted state & invariants | `state.scheduled` delivery items (`productId = canonical delivery dest`, `dueDay`, `dueYearIndex`, `quantity`), `state.competitors.elevatorSlots[].farmBookedUnits` bounded by `capacityUnits` (`invariants-advanced-systems.ts:735–737`). | source-verified |
| Observation / alert | Full-slot alert → `get_elevator_slots` (observe-alerts.ts:3270–3277); matrix `destinations[]` with `remainingCapacityBu`; `OUT_OF_HOURS` result gives `enablingTool:'schedule_delivery'`. | source-verified |
| Ledger / NAV settlement | Chosen destination's queue idle cost enters `buildSettlementTicket` via `receiving.idleCostCents` (logistics.ts:873–881), and `destinations[]` publishes `queueIdleCostCents`, `netRevenueCents`, `discountCents`, `dryingCents`. No NPC cash is posted. | source-verified |
| Exact source symbols | `logistics.ts#getElevatorMatrixTool` (792–935), `#rankHaulDestinations` (434–528), `#unifiedReceivingQueue` (548–572), `#remainingReceivingBu` (151–166), `#receivingDestinationCapacities` (174–189), `#competitorQueueBuForDay` (283–291), `#withFarmSlotReservation` (300–321), `#scheduleDeliveryTool` (676–735); `foundation.ts#elevatorSlotReport` (1015–1034); `observe-alerts.ts` (3268–3282). | source-verified |

## Notes

- The enabling alternative is real but constrained: with 5,000 bu NPC occupancy
  charged against each receiving key, only `coop_contract`, `processor` and
  `feed_mill` can accept a new load. `get_elevator_matrix` will rank them, but its
  `remainingCapacityBu` column is computed as if no NPC were booked (NPC-02), so
  the agent must also read `npcBookedBu` or use `get_elevator_slots` to avoid an
  apparent contradiction.
- `get_market_offers` (`observe.ts#getMarketOffersTool` 1716–1766) publishes
  `deliverySlotsByBuyer` from the static catalog `channel.delivery_slots`
  (1748–1750) with no `competitorQueueBuForDay`; this is a second, weaker instance
  of the same "offers ignore occupancy" pattern and is folded into NPC-02.
- No fixed-seed dispatcher probe was run; the route-around conclusion is a static
  consequence of the gate arithmetic, not a runtime observation.
