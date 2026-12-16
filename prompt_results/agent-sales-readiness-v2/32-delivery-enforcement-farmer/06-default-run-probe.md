# Stage 6 — Default-run probe

Question: in the default run, does `sell_spot` silently settle direct and skip delivery entirely?

## What works

- **source-verified** The run-level authority says delivery is enforced in the default run:
  `deliveryEnforcementEnabled` returns true for `configId === 'standard'`
  (`src/farmbench/engine/market-system.ts:277`), and `createScenario` sets exactly that config with
  no elevator (`scenario.ts:769`).
- **source-verified** `settle_elevator` and `schedule_delivery` call `effectiveDeliveryEnforcement`
  directly, so they enforce delivery in the same run (`logistics.ts:1266`, `:2060`).

## What is broken

- **source-verified** `sell_spot` does not enforce in that run: `hasDeliveryInfrastructure` returns
  false (no elevator, config id 'standard' does not contain 'delivery', no persisted flags), so
  `noHaulInfrastructure` is true and `enforceDelivery` is forced to false unless the caller passes
  `enforceDelivery: true` (`markets-tool-sell-spot.ts:86-100`, `:288-293`). The sale therefore settles
  direct, with no DELIVERY_REQUIRED and no DEFERRED branch.
- **source-verified** This is a silent split authority, not a documented opt-in: the tool does not
  report that it ignored the run-level setting.

Fix: remove the local `hasDeliveryInfrastructure` guard from `sell_spot` and rely on
`effectiveDeliveryEnforcement`, which already treats a bare standard run as delivery-enforced.
