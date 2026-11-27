# Stage 4 — Booking dependency

**Status: works when enforcement is on.**

`sell_spot` refuses to settle an undelivered named lot unless the caller opts into scheduling (`:286-304`). `scheduleHaulBooking` (`logistics.ts:598-752`) creates a `kind:'delivery'` scheduled item and a haul work order (`:683-699`), with an optional bound truck validated by `haulLoadGate` (`:660-682`) and capacity checked at `:642-659`.

`haul_load` requires a same-day booking covering the bushels (`SLOT_REQUIRED` at `:960-978`) and consumes it only after work-order creation succeeds (`:1033-1055`). `settle_elevator` requires `lot.storageStructureId === 'elevator'` and returns `NOT_AT_ELEVATOR` with `enablingTool:'haul_load'` and the pending work order's status otherwise (`logistics.ts:1381-1418`).

`appeal`-style caller flags cannot waive this: `scheduleHaulBooking` is internal to `sell_spot` and `settle_elevator` reads only persisted storage location.

**No finding for the dependency itself.** Fix priority is to make the default run actually enforce it (stage 2). Live-caller chain: `sell_spot` (`:305`) → `scheduleHaulBooking` (`logistics.ts:598`) → `createOperationWorkOrder` (`:694`) → `haul_load` (`:960`) → `settle_elevator` (`:1381`). Source-verified, not runtime-probed.
