# Verification - 32

## Fixed evidence setup

- Seed: 42. Ruleset: current. Scenario: "standard diversified farm". Horizon: 365 days.
- No harness run. Runtime behaviour **not re-probed**.

## Verified (source-verified)

- `deliveryEnforcementEnabled` is state-derived and escalate-only (market-system.ts:253-284).
- It returns **true** for `configId === 'standard'` (262), and the standard scenario uses that config (scenario.ts:764).
- The standard scenario has no elevator state and no `extendedSystems.marketSalePaths` (scenario.ts:796-811).
- `sell_spot` computes `enforceDelivery` through a local `hasDeliveryInfrastructure` that omits `configId === 'standard'` (markets-tool-sell-spot.ts:83-97, 284-289), so the default run settles direct.
- The enforced branches `DELIVERY_REQUIRED` (338-356), `scheduleHaulBooking` (357-383) and `DELIVERY_DEFERRED` (688-718) exist and route.
- `settle_elevator` requires a hauled lot and posts cash at the ticket (logistics.ts:1463-1500, 1868-2004).
- `DELIVERY_REQUIRED` lacks `enablingTool` (344-355).

## Not verified

- Actual two-run cash/standing comparison (no run).
- Whether `--seed 1` specifically differs; the source conclusion holds for any standard-config run.

## Queries used

- `deliveryEnforcement|DeliveryWindowMiss|deliveryWindowMiss` in market-system.ts
- `deliveryEnforcementEnabled|applyDeliveryWindowMisses|elevatorQueueThroughput` across src
- `configId` in engine, runner
- `marketSalePaths|deliveryEnforcement|enforceDelivery|logistics` in scenario.ts
- `sell_spot` branch read in markets-tool-sell-spot.ts

## Evidence-class summary

- source-verified: 9.
- source-derived arithmetic (branch outcome): 1.
- committed-artifact: 0.
- runtime-probed: 0.

## Verdict

Overall **Partially functional**. Technical: enforced path works when reached. Economic: the default run bypasses the mandate, so the seam changes outcomes only after D32-1 is fixed.
