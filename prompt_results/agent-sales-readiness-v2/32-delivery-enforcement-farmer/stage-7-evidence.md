# Stage 7 — Evidence

Design intent: committed fixed-seed evidence should distinguish the two enforcement modes.

**Status: no paired enforcement-on/off reference case. (source-verified + committed-artifact)**

`docs/reference/scripted-year-baseline.json` has 12 `mechanicScenarios` including `pulse_grain_sale` (`sell_spot OK`) and `grade_moisture_settlement` (`settle_elevator OK`). Neither declares an enforcement mode, nor asserts a `DELIVERY_REQUIRED` code, booking id or `storageStructureId` transition. The per-lens counterfactual `32-delivery-enforcement-farmer` records only a cash delta.

Observable state that would distinguish the modes exists in code: `sell_spot` echoes `deliveryEnforcementEnabled`, `buyer`, `deliveredLotId`, `queuedBu` and `deliveryWindowMissed` (`:791-817`); `haul_load` echoes `deliveryEnforcementEnabled`, `workOrderId` and `freightCents` (`:1152-1164`); `settle_elevator` records a ticket id in `state.elevator.settlements` (`:1868-1880`).

**Finding (medium, source-verified):** without a paired reference, a regression that flips the default gate would not be caught by `reference:check`. Fix: emit `deliveryEnforcementEnabled`, `deliveredLotId` and `ticketId` in the reference assertions and add two seed-1 scenarios differing only in the `enforceDelivery` argument.
