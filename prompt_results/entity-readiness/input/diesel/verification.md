# Verification — `diesel`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `FUEL_BULK_DISCOUNT_TIERS` / `fuelBulkDiscountRate` | engine/fuel-pricing.ts:4,15 | cost helper + delivery data | source-verified |
| `fuelDeliveryCostCents` / `DIESEL_PRICE_CENTS_PER_L` | engine/fuel-pricing.ts:31,10 | refuel/delivery/quote paths | source-verified |
| `dieselQuoteCentsPerL` | engine/machinery.ts:1152 | registry/machinery-logistics.ts:519, inputs.ts:954, observe.ts:229 | source-verified |
| `refuelTank` / `FUEL_TANK_RESERVE_L` | engine/machinery.ts:495,1121 | refuel handler; burn helper | source-verified |
| `fuelBurnAgainstReserve` | engine/machinery.ts:1221 | machinery-system.ts:364; registry/inputs.ts:966 | source-verified |
| `supplyShockRationingPct` / `activeSupplyShocks` / `expireSupplyShocks` | engine/supply-shocks.ts:131,85,96 | quote + Night revalidation | source-verified |
| `scheduleFuelDelivery` / `orderYardFuel` | tools/registry/machinery-logistics.ts:888,970 | refuel handler | source-verified |
| `deliverDueFuel` | engine/machinery-system.ts:885 | Night delivery, dedupe by lot id | source-verified |
| `computeNav` | engine/scoring.ts:757 | NAV | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | tools/registry.ts:579,741,807,715 | dispatcher/export | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `runTick` | engine/tick.ts:80 | settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and citations.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none (no operator authorization).
- **historical:** prior reports treated as unverified.

## Explicit non-claims

- No fixed-seed 365-day dispatcher run success claimed.
- No diesel-attributable profitability claimed for any seed.
- No claim that `refuelTank` itself enforces the reserve or rejects overfill (the handler does).
- No claim that a caller can inject a price through the public refuel/delivery tools.
