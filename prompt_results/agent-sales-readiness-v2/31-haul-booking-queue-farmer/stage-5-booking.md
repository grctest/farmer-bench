# Stage 5 — Booking

**Status: both tools mutate state and move grain toward a payable ticket.**

`schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1182-1288`) validates the phase against catalog delivery slots (`:1195-1211`), the due day (`:1212-1219`), quantity (`:1220-1227`) and capacity (`:1232-1265`), then appends a `kind:'delivery'` scheduled item with `dueDay`, `dueYearIndex`, `productId` and `quantity` (`:1266-1285`) and mirrors it into the arena slot via `withFarmSlotReservation` (`:299-320`).

`haul_load` (`:895-1179`) resolves the lot and bushels (`:910-946`), ranks destinations (`:950-959`), requires a same-day booking (`:960-978`), checks cash for freight (`:979-988`), validates the truck through `haulLoadGate` (`:1014-1020`), creates a work order (`:1021-1032`), consumes the booking (`:1033-1055`), activates the machine (`:1070-1115`) and posts a balanced freight ledger entry (`:1116-1142`). Its result echoes `dest`, `rankedBuyerId`, `deliveryEnforcementEnabled`, `freightCents`, `workOrderId` and the ranked destinations (`:1143-1176`). Grain ends up in buyer storage for `settle_elevator` (`logistics.ts:1381-1418`).

**No finding for the booking mechanics.** Both are real state mutations, not notices. Live-caller chain: `schedule_delivery` (`:1184`) → `bookedDeliveryBu` (`:530`) → `haul_load` (`:960`) → `createOperationWorkOrder` (`:1021`) → `postLedgerEntry` (`:1116`). Source-verified, not runtime-probed.
