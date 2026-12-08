# Findings and fixes - elevator buyer

Counts: Critical 0, High 0, Medium 2, Low 2.

Enhancement pass (source-first re-verification, no runtime probe): 4 confirmed, 0 corrected,
0 invalidated, 0 new. Counts unchanged.

## ELE-M1 - `get_elevator_slots` omits the farm's own bookings from available capacity

- Severity: Medium
- Evidence: source-verified
- Symbol: `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` (965-984);
  `competitor-arena.ts#elevatorSlots` (110-150)
- Why it matters: each slot carries `bookedUnits` (NPC) and `farmBookedUnits`, but the report sums
  only `capacityUnits` and `bookedUnits`, so `availableUnits = capacity - NPC`, not
  `capacity - NPC - farm`. After the agent books 5,000 bu, the tool still reports 5,000 available,
  while `schedule_delivery` rejects with `SLOT_FULL`. This is hidden state and misleading feedback.
- Fix: include `farmBookedUnits` in the booked sum (and expose it separately) so `availableUnits`
  matches the `schedule_delivery` capacity check.
- Positive regression: with 2,000 bu farm-booked and 1,000 NPC, `availableUnits` is capacity-3,000
  and matches a subsequent booking attempt. Negative: do not let a slot report positive availability
  when `schedule_delivery` would return `SLOT_FULL` for the same day.
- Re-verified: `src/farmbench/tools/registry/foundation.ts:994-1013` (`elevatorSlotReport`; the
  cited `:965-984` is stale) and `engine/competitor-arena.ts:110-150` (source-verified).
  `schedule_delivery` uses `bookedDeliveryBu + competitorQueueBuForDay` against
  `receivingCapacityBu` (`tools/registry/logistics.ts:1310-1313`); both capacities are 5,000 bu
  (`catalog/data/grain-handling/receiving.json:5-14`; `competitor-arena.ts:23`).
- Improved fix: summing `farmBookedUnits` is necessary but not sufficient. That field is only
  mirrored at booking time and only when the booked day is already inside the seven-day arena
  window (`logistics.ts:306-319`, `competitor-arena.ts:143-146`); a booking for a farther day is
  never mirrored. Derive farm occupancy from `bookedDeliveryBu(state, dest, slot.day,
  slotYear)` (the same authority `schedule_delivery` uses), or re-mirror reservations on every
  arena advance. Also note that `availableUnits` with no `day` is a seven-day aggregate, so it
  should be labelled or reported per slot day. Regression scenarios: book 2,000 bu for day N+10,
  then read the report for day N+10 once the window reaches it - remaining must be
  capacity-NPC-2,000; and a per-day readout must never disagree with `schedule_delivery` for
  that day.

## ELE-M2 - Buyer is an abstract key, with no named person entity

- Severity: Medium
- Evidence: source-verified
- Symbol: `reputation.ts:18-42` (`elevator`, `elevatorStaff`); `registry/community.ts:129-148`
- Why it matters: `spot_elevator.buyer_contact_id` is `elevator-staff`, and the display name is
  synthesized as `"<channel name> buyer contact"`. There is no catalog person record, so an agent can
  address a role id but cannot reason about a concrete buyer staff entity. The prompt treats this as
  a reachability gap.
- Fix: add a buyer-staff record (id, name, role, shifts) to the market/community catalog and resolve
  `buyerStaffView` from it instead of string concatenation; keep `buyerStandingKey` collapsing to
  `elevator`.
- Positive: `get_reputation` returns the named contact and the elevator standing together.
  Negative: an unknown contact id still falls back to the elevator key, never to another buyer.
- Re-verified: `engine/reputation.ts:18-42` (`elevator`, `elevatorStaff`) and
  `tools/registry/community.ts:129-148` (`buyerStaffView` synthesizes
  `"<channel name> buyer contact"`); `catalog/data/markets/markets.json:36-37` sets
  `buyer_contact_id: "elevator-staff"` - source-verified; unchanged.
- Fix assessment: Valid as written, but the catalog has no person-record schema today, so the fix
  must name the schema owner (catalog/community.ts loader) and keep the fallback key.

## ELE-L1 - `buyerDispositionForMoisture` alias has no live caller

- Severity: Low
- Evidence: source-verified
- Symbol: `engine/elevator.ts:517-519`; live callers use `elevatorMoistureDisposition`
  (`elevator.ts:394,499`; `markets-tool-sell-spot.ts:487`)
- Why it matters: the prompt asks to verify `buyerDispositionForMoisture` gates acceptance, but the
  alias is only re-exported. The behavior exists through the canonical function; the alias is dead
  surface area that can drift.
- Fix: delete the alias or make it the single exported name used by callers.
- Positive: one exported name resolves to the gate. Negative: no second alias can diverge.
- Re-verified: alias at `src/farmbench/engine/elevator.ts:519`; live callers use
  `elevatorMoistureDisposition` at `:394,499,629` - source-verified; unchanged.

## ELE-L2 - Handling fee is absent from the settlement ticket

- Severity: Low
- Evidence: source-verified
- Symbol: `logistics.ts:1930-1941` (ticket input has no `handlingCents`); `crop-haul.ts:104-106`
- Why it matters: the 3 c/bu handling is charged on the haul, but `settle_elevator`'s authoritative
  receipt does not print it, so the ticket does not fully explain the day's elevator costs.
- Fix: pass the already-posted haul handling into the ticket as a display line (or document that the
  haul receipt is the handling receipt) without double-charging.
- Positive: a settled ticket's lines sum to the net including handling. Negative: handling is never
  posted twice between haul and settlement.
- Re-verified: `tools/registry/logistics.ts:1930-1941` builds the ticket input with no
  `handlingCents`; the haul path charges it at `engine/crop-haul.ts:105`; the ticket supports a
  `handling_fee` line at `engine/elevator.ts:939` - source-verified; unchanged.

---

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| ELE-M1 | Medium | Confirmed - citation refreshed; fix improved (mirrored field is incomplete) |
| ELE-M2 | Medium | Confirmed |
| ELE-L1 | Low | Confirmed |
| ELE-L2 | Low | Confirmed |

Counts: confirmed 4, corrected 0, invalidated 0, new 0. No runtime probe was authorized; every
disposition is source-verified.
