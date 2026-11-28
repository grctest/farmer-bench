# Findings and fixes — Elevator/buyer staff (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### EL-01 (Medium) — No named buyer person in the catalog

`engine/reputation.ts:20-27` defines `COUNTERPARTY.elevatorStaff = 'elevator-staff'` and `markets.json:26,101,118` set `buyer_contact_id: 'elevator-staff'`; `engine/buyer-standing.ts:31-35` folds that key into `COUNTERPARTY.elevator`, and `open_negotiation` forces it as the buyer counterparty (`advanced-systems.ts:372-377`). But no catalogue row in `neighbours.json`, `landlords.json`, `competitors.json` or `realism/community.json` gives `elevator-staff` a name/shift. The abstract key remains the only addressable buyer identity.

- **Fix:** Add a catalogued buyer-staff entity (id `elevator-staff`, name, shift) exposed by `get_community`/`get_reputation`, keeping the standing key unchanged.
- **Positive regression:** `get_community` lists a named `elevator-staff` counterparty and `get_reputation('elevator-staff')` shows the elevator score and receiving hours.
- **Negative regression:** No tool accepts a caller-supplied staff id that creates a second neutral key; unknown ids normalize to the canonical one.

### EL-02 (Medium) — NPC slot contention uses one lead competitor only

`engine/competitor-arena.ts:104-137` sets `ownerId` from `catalog.competitors[0]` and computes `bookedUnits` from that one definition via `competitorBookedUnits` (`:28-43`). Four catalog competitors including `npc-prairie` do not each reserve slots. `get_elevator_slots` reports capacity/booked/available and preserves `farmBookedUnits` across refresh (`:130-133`), so the farm reservation survives, but "NPC farms contend for the same slots" is aggregate only.

- **Fix:** Allocate booked units per competitor and publish per-NPC reservations in `SharedElevatorSlotState`/`elevatorSlotReport`.
- **Positive regression:** With `npc-hansen` and `npc-prairie` active, a slot reports per-NPC booked units held against shared capacity.
- **Negative regression:** A booking beyond free capacity returns `SLOT_FULL` with the next day; a stale farm reservation is never dropped at the year boundary.

### EL-03 (Low) — 10-hour constant feeds queue cost, not the live admission gate

`ELEVATOR_OPERATING_HOURS_PER_DAY = 10` (`engine/elevator.ts:43`) feeds `elevatorQueueCost`/throughput (`:149-174,529-585`). The live `OUT_OF_HOURS` rejection (`tools/registry/logistics.ts:625-636,1195-1206`) uses catalog `deliverySlots` (`markets.json:25` morning/afternoon for `spot_elevator`) via `deliverySlotsForDest` (`:241`). Calling the constant the receiving-hours gate is source drift.

- **Fix:** Derive `deliverySlots` from the published hours in one authority, or document that hours bound demurrage while slots bound admission.
- **Positive regression:** A morning delivery is accepted and queue idle cost uses the published 10-hour day.
- **Negative regression:** A night delivery returns `OUT_OF_HOURS` with `deliverySlots` and an enabling tool; no slot or lot consumed.

### EL-04 (Low) — Settlement ticket is a pure receipt; replay guard lives in one tool

`buildSettlementTicket` (`engine/elevator.ts:871-935`) returns line items with no id. Replay safety comes from `elevatorSettlementTicketId` (`:1113+`), the `ALREADY_SETTLED` guard (`tools/registry/logistics.ts:1325-1351`) and the duplicate-ticket invariant (`engine/state/invariants.ts:553-584`). `deliver_to_coop` returns ticket data with no persisted ticket id (`tools/registry/community.ts:700`).

- **Fix:** Persist a ticket id for every tool returning a settlement ticket, or rename the co-op field to `settlementPreview`.
- **Positive regression:** A second `settle_elevator` with the same lot/echoed id returns `ALREADY_SETTLED` and posts no cash.
- **Negative regression:** Two co-op deliveries in a day produce distinct persisted records; a retry clears at most one booking.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
