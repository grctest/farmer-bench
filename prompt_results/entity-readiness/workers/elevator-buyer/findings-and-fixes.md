# Findings and fixes — The elevator buyer staff

### EL-01 (Medium) — No named buyer person ID exists in the catalog

`COUNTERPARTY.elevatorStaff = "elevator-staff"` (`engine/reputation.ts:27`) and `markets.json` `buyer_contact_id: "elevator-staff"` give a named key, and `buyerStandingKey` folds it into `COUNTERPARTY.elevator` (`engine/buyer-standing.ts:24-27`). Neither `neighbours.json` nor `landlords.json` has a named staff record with a name/shift, so the abstract key is still the only addressable buyer identity.

- **Fix:** Add a catalogued buyer-staff entity (id `elevator-staff`, name, shift) exposed by `get_community`/`get_reputation`, keeping the standing key unchanged.
- **Positive regression:** `get_community` lists a named `elevator-staff` counterparty and `get_reputation("elevator-staff")` shows the elevator score and receiving hours.
- **Negative regression:** No tool accepts a caller-supplied staff id that creates a second neutral standing key; unknown ids are normalised to the canonical one.

### EL-02 (Medium) — NPC slot contention is modelled through one lead competitor only

`elevatorSlots` sets `ownerId` from `catalog.competitors[0]` and computes `bookedUnits` from that one definition (`engine/competitor-arena.ts:104-137`); four catalog competitors (including `npc-prairie`) do not each reserve slots. `get_elevator_slots` reports capacity/booked/available and preserves `farmBookedUnits` across refresh (`:218-223`), so the farm reservation survives, but "NPC farms contend for the same slots" is aggregate only.

- **Fix:** Allocate booked units per competitor and publish per-NPC reservations in `SharedElevatorSlotState` and `elevatorSlotReport`.
- **Positive regression:** With `npc-hansen` and `npc-prairie` active, a slot reports per-NPC booked units and the farm sees who holds contested capacity.
- **Negative regression:** A second booking beyond free capacity returns `SLOT_FULL` with the next day; a stale farm reservation is never dropped at the year boundary.

### EL-03 (Low) — The 10-hour constant feeds queue cost, not the live delivery gate

`ELEVATOR_OPERATING_HOURS_PER_DAY = 10` feeds `elevatorQueueCost`/throughput (`engine/elevator.ts:43,149-174,585,667`), but the live `OUT_OF_HOURS` rejection (`tools/registry/logistics.ts:628-636,1195-1206`) uses catalog `deliverySlots` (morning/afternoon for `spot_elevator`). Calling the hours constant the receiving-hours gate is source drift.

- **Fix:** Derive `deliverySlots` from the published hours in one authority, or document that hours bound demurrage while slots bound admission.
- **Positive regression:** A morning delivery is accepted and queue idle cost uses the published 10-hour day.
- **Negative regression:** A night delivery returns `OUT_OF_HOURS` with `deliverySlots` and an enabling tool; no slot or lot is consumed.

### EL-04 (Low) — Settlement ticket is a pure receipt; replay protection lives in one tool

`buildSettlementTicket` (`engine/elevator.ts:871-935`) returns line items with no id; replay safety comes from `elevatorSettlementTicketId` and the `ALREADY_SETTLED` guard (`tools/registry/logistics.ts:1319-1351`) plus the duplicate-ticket invariant (`engine/state/invariants.ts:541-572`). `deliver_to_coop` returns ticket data with no persisted ticket id.

- **Fix:** Persist a ticket id for every tool returning a settlement ticket, or rename the co-op field to `settlementPreview`.
- **Positive regression:** A second `settle_elevator` with the same lot or echoed id returns `ALREADY_SETTLED` and posts no cash.
- **Negative regression:** Two co-op deliveries in a day produce distinct persisted records; a retry clears at most one booking.

