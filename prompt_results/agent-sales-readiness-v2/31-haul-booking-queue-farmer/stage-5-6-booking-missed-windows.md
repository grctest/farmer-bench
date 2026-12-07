# Stage 5-6 - Booking and missed windows

Do `schedule_delivery`/`haul_load` move grain toward a payable ticket, and does `applyDeliveryWindowMisses` fire on an expired booking?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Booking mutation | `schedule_delivery` logistics.ts:1344-1363 appends a `delivery` item and reserves the farm slot (`withFarmSlotReservation`) | source-verified | Persisted booking |
| Haul mutation | `haul_load` 1099-1133 creates a haul work order, consumes the booking, 1194-1210 charges freight | source-verified | Grain moves |
| Ticket dependency | `settle_elevator` requires `storageStructureId === 'elevator'` (1463-1500) | source-verified | Booking -> haul -> ticket |
| Miss sweep | `applyDeliveryWindowMisses` [[src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses]] 889-... | source-verified | Removes expired bookings |
| Night caller | market-system.ts:439 inside `if (clock.phase === 'night')` | source-verified | Runs nightly |
| Penalty | 8c/bu `DELIVERY_MISS_PENALTY_CENTS_PER_BU` (market-system.ts ~880, 939) | source-verified | Cash + funds marker |
| Standing dock | market-system.ts:906-931 | source-verified | Once per booking |

## Trace

The booking is the unit the Night sweep inspects: a `delivery` item past its `dueDay/dueYearIndex` with positive quantity is removed, the buyer's standing is docked, a `DELIVERY_WINDOW_MISSED` notice is emitted, and a per-buyer penalty is posted. Because the item is removed, the penalty is charged once.

`haul_load` consumes the booking on success, so a completed haul does not later get swept as a miss.

## What is broken/missing

Nothing at this stage. The chain booking -> haul -> ticket is coherent and the miss path is live on Night.
