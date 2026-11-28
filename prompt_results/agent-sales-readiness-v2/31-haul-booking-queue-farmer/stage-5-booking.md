# Stage 5 — Booking

Design intent: `marketing-channels#Elevator and freight` and `tools#Dispatcher sessions` require `schedule_delivery` and `haul_load` to mutate state toward a payable ticket.

**Status: both tools mutate state. (source-verified)**

`schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1184`) validates phase, due day, quantity and capacity (`:1232-1267`), appends a `kind:'delivery'` scheduled item with `dueDay`, `dueYearIndex`, `productId` and `quantity` (`:1266-1285`), and mirrors it into the arena slot via `withFarmSlotReservation`.

`haul_load` (`:897`) resolves the lot and bushels (`:910-946`), ranks destinations (`:950-959`), requires a same-day booking (`:960-978`), checks cash for freight (`:979-988`), validates the truck via `haulLoadGate` (`:1014-1020`), creates a work order (`:1021-1032`), consumes the booking (`:1033-1055`), activates the machine (`:1070-1115`) and posts a balanced freight ledger entry (`:1116-1142`). Its result echoes `dest`, `rankedBuyerId`, `deliveryEnforcementEnabled`, `freightCents`, `workOrderId` and ranked destinations (`:1143-1176`). Grain ends up in buyer storage for `settle_elevator` (`:1381-1418`).

**No finding for the booking mechanics.** Both are real state mutations, not notices.

Live chain: `schedule_delivery` (`:1184`) → `bookedDeliveryBu` (`:530`) → `haul_load` (`:960`) → `createOperationWorkOrder` (`:1021`) → `postLedgerEntry` (`:1116`).
