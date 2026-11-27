# Stage 7 — Evidence

**Status: no paired enforcement-on/off reference case.**

`docs/reference/scripted-year-baseline.json` records `pulse_grain_sale` (`:47-74`, `sell_spot OK`, `ledgerBalanced:true`, `targetValueFlowCents:46000`) and `grade_moisture_settlement` (`:126-143`, `settle_elevator OK`). Neither declares an enforcement mode, and neither asserts a `DELIVERY_REQUIRED` code, a booking id, or a `storageStructureId` transition. The seed-1 attempt list (`:14-45`) is the scripted driver, not a delivery-policy comparison.

Observable state that would distinguish the modes exists in code: `sell_spot` echoes `deliveryEnforcementEnabled`, `buyer`, `deliveredLotId`, `queuedBu` and `deliveryWindowMissed` (`:791-817`); `haul_load` echoes `deliveryEnforcementEnabled`, `workOrderId` and `freightCents` (`:1152-1164`); `settle_elevator` records a ticket id in `state.elevator.settlements` (`:1868-1880`).

**Finding (medium, source-verified):** without a paired reference, a regression that flips the default gate would not be caught by `bun run reference:check`. Fix: emit `deliveryEnforcementEnabled`, `deliveredLotId` and `ticketId` in the reference tool-code assertions, and add two seed-1 scenarios that differ only in the `enforceDelivery` argument.

Live-caller chain: `scripted-year-baseline.json:47` → tool code list (`:60-73`) → `sell_spot` result (`:751-819`). Source-verified, not runtime-probed.
