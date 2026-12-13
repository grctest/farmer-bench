# Stage 5 - Booking

**Question:** do `schedule_delivery` and `haul_load` mutate state and move grain toward a payable ticket?

**Answer:** yes. The chain is a real state machine from a dated slot to grain in elevator storage, with freight and handling posted.

## What works (source-verified)

- `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1303-1410`) validates the receiving phase (`OUT_OF_HOURS`), the day, the bushels and the capacity, then appends a `delivery` scheduled item and mirrors the reservation into the shared arena slot (`withFarmSlotReservation`, `:307-328`). Overbooking returns `SLOT_FULL` (`:1354-1387`).
- `haul_load` (`logistics.ts:952-1302`) requires the same-day booking (`:1078-1096`), resolves the destination from the booking, gates the bound truck through `haulLoadGate` (`src/farmbench/engine/crop-haul.ts:391-459`), creates and activates a haul work order (`:1143-1237`), posts freight to `marketing`/`cash` (`:1238-1254`) and consumes the booking (`:1155-1176`).
- A truck bound to another live truck order is refused with `TRUCK_ALREADY_BOUND` (`src/farmbench/engine/scheduler/capacity.ts:267-304`; documented in `lat.md/machinery-labor.md`).
- Haul completion (`applyHaulWorkOrder`, `crop-haul.ts:471-718`) is single-shot on the receipt id `L-<order>-ELEV` (`:84-97`, `:477-478`), posts the handling fee (`:563-572`), moves the grain into the `elevator` receiving structure (`:584-674`), carries quality/provenance (`:592-673`) and removes the fulfilled delivery booking (`:675-705`).
- `sell_spot` with `scheduleHaul: true` is the alternate entry: it ranks destinations and calls the same `scheduleHaulBooking` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:311-368`).
- Caller prices are rejected/ignored on the sale paths; the freight distance and rate are engine constants (`logistics.ts:1097-1109`; `PROVISIONAL_FREIGHT_CENTS_PER_KM` in `src/farmbench/engine/elevator.ts:55-58`).

## What is broken or missing for an agent

### G31-06 - Truck payload gate uses one bushel weight for every crop

`haulLoadGate` converts payload to bushels with `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`crop-haul.ts:412-423`; constant at `src/farmbench/engine/elevator.ts:39-40`), and `truckLoadsForBushels`/`truckCapacityBu` are called with the default everywhere (`logistics.ts:479`, `:1097`, `:1282`; `src/farmbench/tools/registry-work-order-activation.ts:588`; `src/farmbench/engine/machinery-system.ts:829`; `src/farmbench/tools/registry/storage.ts:1968`). Soybean and wheat test at 60 lb/bu (the comment at `elevator.ts:39` says soybean uses 60). At 56, the gate accepts about 892 bu; at 60 the same load is 53,570 lb, above the 50,000-lb (25 short ton) payload and above the per-axle share used for spring limits. The GVW and axle checks also compare only the grain weight, not the truck/trailer tare (`crop-haul.ts:423-453`). The lot's test weight is available on the lot (`testWeight`) and is ignored.

**Fix:** pass the lot's (or crop catalog's) bushel weight into `truckCapacityBu`, `truckLoadsForBushels` and `haulLoadGate`; add tare to the GVW/axle comparison or document that the limits are grain-only.

### G31-08 - Partial haul completion removes a delivery booking it did not consume

`haul_load` reduces the booking by the hauled bushels (`logistics.ts:1155-1176`). At completion, `applyHaulWorkOrder` removes the first delivery row for the destination whose quantity is within `1e-6` of the hauled bushels (`crop-haul.ts:675-705`). A 200-bu booking with a 100-bu haul leaves a 100-bu row that matches and is deleted, silently releasing the rest of the reservation (and the missed-window penalty for the unhauled grain).

**Fix:** persist the consumed booking id on the haul work order and remove exactly that id at completion; never match by destination and quantity.

## Evidence

- Source symbols: `schedule_delivery`, `haul_load`, `applyHaulWorkOrder`, `haulLoadGate`, `truckCapacityBu`.
- Live-caller chain: `schedule_delivery` -> scheduled item -> `haul_load` -> work order -> `applyHaulWorkOrder` -> received lot `L-<order>-ELEV` -> `settle_elevator`.
- No dispatcher probe was run.
