# Stage 3 — Sell branches

Question: do the `sell_spot` DELIVERY_REQUIRED and DEFERRED branches in markets-tool-sell-spot.ts both
exist and route correctly?

## What works

- **source-verified** The DELIVERY_REQUIRED branch exists: when `enforceDelivery` and the preflight
  lot is not already at the elevator/destination, the tool refuses with `DELIVERY_REQUIRED`,
  `enablingTool: 'haul_load'` and a reason naming `haul_load/settle_elevator` or `scheduleHaul=true`
  (`markets-tool-sell-spot.ts:342-360`).
- **source-verified** With `scheduleHaul: true` (or a truck id) it books a same-day delivery through
  `scheduleHaulBooking` and returns `DELIVERY_SCHEDULED` instead of settling (`:362-390`).
- **source-verified** The DEFERRED branch exists inside settlement: when the receiving queue cannot
  unload the offered bushels, it returns `DELIVERY_DEFERRED` with `queuedBu`, `deferredBu` and
  `queueWaitHours` before any cash moves (`:723-745`).

## What is broken

- **source-verified** The branches are gated by `enforceDelivery`, which in the default run is
  computed as false by the local infrastructure guard:
  `noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input['enforceDelivery'] !== true;
  enforceDelivery = noHaulInfrastructure ? false : effectiveDeliveryEnforcement(...)`
  (`markets-tool-sell-spot.ts:288-293`). `hasDeliveryInfrastructure` (`:86-100`) omits
  `configId === 'standard'`, so a standard run with no elevator object never reaches either branch.
- **source-verified** `settle_elevator` and `schedule_delivery` do not have this guard, so the same
  run is delivery-enforced in logistics but direct in `sell_spot`.

Fix: delete the local guard (call `effectiveDeliveryEnforcement` directly) or add `standard` to
`hasDeliveryInfrastructure`.
