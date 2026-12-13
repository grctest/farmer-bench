# Stage 3 - Slot booking and hauling

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. All claims source-verified.

## `schedule_delivery`

| Trace field | Value |
|---|---|
| Tool | `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1306`) |
| Phase | `M/A/E` |
| Handler | `logistics.ts:1319-1410` |
| Gates | receiving hours `deliveryWithinHours` (`:1323-1334`), day 1-365 (`:1335-1343`), positive bushels (`:1344-1352`), capacity farm + NPC + requested (`:1353-1385`) |
| Rejection codes | `OUT_OF_HOURS`, `VALIDATION_ERROR`, `SLOT_FULL` (with `nextAvailableDay`) |
| Mutation | appends a `delivery` item to `state.scheduled` and mirrors it into `competitors.elevatorSlots[].farmBookedUnits` (`:1395-1403`, `withFarmSlotReservation` `:307-331`) |
| Persisted state | `scheduled[]` (`id`, `dueDay`, `dueYearIndex`, `productId`, `quantity`, `unit`) |

## `haul_load`

| Trace field | Value |
|---|---|
| Tool | `haul_load` (`logistics.ts:955`) |
| Phase | `M/A/E` |
| Handler | `logistics.ts:964-1300` |
| Gates | lot exists and is `bu` (`:976-996`), quantity within unreserved lot (`:998-1013`), no pending haul (`:1014-1032`), no crop-share reservation (`:1033-1041`), same-day booking covers bushels -> `SLOT_REQUIRED` (`:1077-1090`), freight cash (`:1094-1100`), queue deferral, machine capability (`haulLoadGate`, `:1121-1126`) |
| Mutation | creates a `haul_grain` work order (`:1127-1140`), consumes the booking only after order creation succeeds (`:1142-1170`), activates machine/operator, posts freight to `marketing`/`cash` (`:1255-1273`) |
| Activation failure | returns before freight with the gate's code and `enablingTool` (`:1205-1245`) |

## `sell_spot` booking helper

`scheduleHaulBooking` (`logistics.ts:608-790`) is the shared booking + haul path
used by `sell_spot` with `scheduleHaul:true`
(`src/farmbench/tools/registry/markets-tool-sell-spot.ts:383-400`). It books the
delivery window and binds an explicit truck, then activates it.

## Verified defects

- **E30-R1 (Medium):** capacity truth split (see stage 2).
- **E30-R2 (Low):** `haul_load` picks its covering booking as the first same-day
  delivery item with enough bushels, without matching the lot's crop or the
  buyer the agent intended (`logistics.ts:1057-1075`). With several same-day
  bookings the load can be routed to a different buyer than the one the booking
  was made for; the result does echo `dest`/`bookingDest`.
- **E30-R2b (Low):** after a haul consumes `state.scheduled`
  (`logistics.ts:1142-1168`) the mirrored `farmBookedUnits` on the arena slot is
  not reduced, and `applyDeliveryWindowMisses`
  (`src/farmbench/engine/market-system.ts:1026-1130`) removes missed items
  without touching it either. The slot readout therefore drifts from the
  booking authority.

## Stage verdict

**Partially functional.** Booking and hauling are real, double-book-safe and
freight-posting; the ambiguity is which booking a load consumes and how the
slot mirror stays consistent.
