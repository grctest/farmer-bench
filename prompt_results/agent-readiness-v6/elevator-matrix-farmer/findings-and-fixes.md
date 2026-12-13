# Findings and fixes - elevator-matrix farmer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 0, Medium 1, Low 3.

## Medium

### E30-R1 - Receiving-capacity truth is split across three public surfaces

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/logistics.ts:155-170`
  (`remainingReceivingBu`), `:488-500` (ranking filter),
  `:1353-1385` (`schedule_delivery` capacity check),
  `src/farmbench/engine/observe-views.ts:1520-1540` (`get_market_standing`
  slice), `src/farmbench/engine/competitor-arena.ts:120-150`.
- **Why:** the matrix and ranking compute remaining capacity as
  `capacity - farm scheduled`, ignoring NPC `bookedUnits`; `schedule_delivery`
  rejects when farm + NPC + requested exceeds capacity; the standing slice
  reports `capacity - bookedUnits - farmBookedUnits`. A destination shown with
  room can be unbookable, and the three numbers disagree.
- **Fix:** one helper `availableReceivingBu(state, dest, day, year)` used by all
  three surfaces, subtracting both farm (`state.scheduled` / `farmBookedUnits`
  kept in sync) and NPC bookings.
- **Positive regression:** with NPC slots at capacity, the matrix lists no
  remaining capacity and `schedule_delivery` returns `SLOT_FULL` - the two
  agree.
- **Negative regression:** an empty day reports full capacity and books
  successfully.

## Low

### E30-R2 - `haul_load` can consume a booking made for a different buyer

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/logistics.ts:1057-1090`.
- **Why:** the covering booking is the first same-day delivery item with
  `quantity >= bushels`; the lot's crop and the intended buyer are not matched.
  With two same-day bookings the load can be routed to the wrong buyer and the
  wrong booking consumed. The result echoes `dest`/`bookingDest`, so it is
  observable, not silent.
- **Fix:** filter the covering booking by `canonicalDeliveryDest(requestedDest)`
  when the caller names a destination, and by the lot's market crop otherwise.
- **Positive regression:** two same-day bookings (A and B); `haul_load` with
  `dest: B` consumes B's booking and routes to B.
- **Negative regression:** no booking for B -> `SLOT_REQUIRED` with B named.

### E30-R2b - `farmBookedUnits` drifts from the booking authority

- **Evidence class:** source-verified.
- **Where:** `logistics.ts:1142-1168` (booking consumption), `:307-331`
  (mirror), `src/farmbench/engine/market-system.ts:1117-1119` (miss removal).
- **Why:** hauling and missed windows remove `state.scheduled` entries but not
  the mirrored `farmBookedUnits`, so the standing readout under-reports
  available capacity for the rest of the day.
- **Fix:** decrement `farmBookedUnits` wherever a delivery item is consumed or
  missed (or derive the slot view from `state.scheduled` and keep one source).
- **Positive regression:** after a haul, the standing slice's available units
  return to their pre-booking value.
- **Negative regression:** an unconsumed booking still reserves its bushels.

### E30-R3 - The matrix preview ticket omits several settlement stages

- **Evidence class:** source-verified.
- **Where:** `logistics.ts:870-893` (preview) vs `:1650-2010` (settlement).
- **Why:** the preview uses the realized price and the offer's drying/discount
  lines but not scale shrink, severe-moisture rejection, the mycotoxin grade
  cap, inspection reveal or the certification premium. The preview
  `settlementCents` can overstate the real net.
- **Fix:** build the preview through the same ticket builder as settlement
  (sharing shrink/dockage helpers), and mark unavailable stages explicitly.
- **Positive regression:** a 20% moisture lot shows shrink and drying in the
  preview and the preview net equals the settled net for a dry, clean lot.
- **Negative regression:** a severely wet lot is flagged as rejectable in the
  preview instead of showing a positive settlement.

### E30-R4 - The delivery-miss penalty fund is added and cleared in the same Night pass

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/market-system.ts:1069-1106`;
  `src/farmbench/engine/buyer-standing.ts:132-138`.
- **Why:** miss bushels are added to `funds[delivery_miss:<buyer>]` and then
  subtracted before saving, so `deliveryMissPenaltyCents` reads zero in later
  sales. The cash penalty and standing drop do persist; only the per-bushel
  price penalty is dead.
- **Fix:** either keep the fund populated until the next sale clears it (and
  document the double charge against the Night cash penalty), or remove the
  fund/penalty field and rely on standing alone.
- **Positive regression:** after a miss, the next sale shows the documented
  per-bushel penalty exactly once.
- **Negative regression:** a sale with no prior miss shows zero penalty.
