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

## Enhancement pass

Re-read all six report documents, the source prompt (prompts/sales-prompts/32-delivery-enforcement-farmer.md) and the named design docs (lat.md/events-markets.md, lat.md/marketing-channels.md, lat.md/compliance-trade.md), then re-derived each finding from current source with read/grep only.

### Re-verified against current source

- `deliveryEnforcementEnabled`: market-system.ts:253-284 (`standard` at 262, escalate-only override 261).
- Standard scenario: scenario.ts:762-811 (`configId: 'standard'`, `extendedSystems` only `wellbeing`).
- Local gate and helper: markets-tool-sell-spot.ts:83-97, 284-289.
- Enforced branches: markets-tool-sell-spot.ts:334-356, 357-383, 688-718, 722-744.
- Observation logistics block: observe.ts:288-299; grep for `deliveryEnforcement|enforceDelivery` in observe.ts returns no observation field.
- `settle_elevator` gate and ticket: logistics.ts:1437-1500, 1868-2004.
- `effectiveDeliveryEnforcement`: logistics.ts:276-286.

### Corrections / invalidations

- None. D32-1 through D32-4 all still reproduce; D32-4's fix was improved (do not silently swap the pricing engine), not its finding.

### Added

- NEW-01 (Medium): an unknown non-empty `lotId` is never rejected; `preflightLot` and `lot` stay undefined, so the delivered check at 334-338 is skipped and `sellSpot` settles the first matching lot at 722-744.

### Could not re-verify

- Actual two-run cash/standing comparison. No harness run; runtime not re-probed. Fixed setup for a future probe: seed 42, current ruleset, "standard diversified farm", 365 days; run once default and once with `enforceDelivery: true`, sell the same lot, assert default settles immediately and enforced requires booking/haul.

### Queries used in this pass (grep/read)

- `deliveryEnforcement|enforceDelivery` in observe.ts, market-system.ts; full read of market-system.ts:230-309
- `hasDeliveryInfrastructure` read in markets-tool-sell-spot.ts:82-97
- read of scenario.ts:740-828 and logistics.ts:255-304

### Evidence-class summary (enhancement pass)

- source-verified: 10 re-checked claims.
- source-derived: 1 (default-run branch outcome).
- runtime-probed: 0.
