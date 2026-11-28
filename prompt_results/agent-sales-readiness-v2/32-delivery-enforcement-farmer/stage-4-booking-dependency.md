# Stage 4 — Booking dependency

Design intent: an enforced sale must refuse cash until logistics has a binding booking and haul.

**Status: works when enforcement is on. (source-verified)**

`sell_spot` refuses to settle an undelivered named lot unless the caller opts into scheduling (`:286-304`). `scheduleHaulBooking` (`logistics.ts:598-752`) creates a `kind:'delivery'` scheduled item and a haul work order (`:683-699`), validates an optional truck via `haulLoadGate` (`:660-682`) and checks capacity at `:642-659`.

`haul_load` requires a same-day booking covering the bushels (`SLOT_REQUIRED` at `:960-978`) and consumes it only after work-order creation succeeds (`:1033-1055`). `settle_elevator` requires `lot.storageStructureId === 'elevator'` and returns `NOT_AT_ELEVATOR` with `enablingTool:'haul_load'` plus the pending work order status otherwise (`logistics.ts:1381-1418`). Caller flags cannot waive this: `settle_elevator` reads only persisted storage location.

**No finding for the dependency itself.** Priority is making the default run enforce it (stage 2).

Live chain: `sell_spot` (`:305`) → `scheduleHaulBooking` (`logistics.ts:598`) → `createOperationWorkOrder` (`:694`) → `haul_load` (`:960`) → `settle_elevator` (`:1381`).
