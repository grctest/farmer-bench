# Verification - diesel

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- `diesel` loads as one 120c/L `fuel` row with `price_index: diesel`, `supplier_id: fuel_terminal` and two `quote_adjustments` (`src/farmbench/catalog/data/products/fuel.json`).
- The shared quote is catalog base (120 fallback) x active shock x macro coupling (`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1492-1523`).
- Bulk tiers are volume-based and delivery cost floors the base (`src/farmbench/engine/fuel-pricing.ts:15-55`).
- `refuel` caps at capacity, keeps the 5 L reserve for burn, rejects a full tank, and rejects yard overflow (`src/farmbench/tools/registry/machinery-logistics.ts:932-951`, `1037-1051`, `1390-1410`; `src/farmbench/engine/machinery.ts:1562-1582`).
- The winter-swap branch consumes/charges litres while writing the tank back unchanged (`machinery-logistics.ts:940-950`, `982-998`, `1103-1108`).
- A fractional shortfall reaches the integer guard in `fuelDeliveryCostCents` (`machinery-logistics.ts:932-1052`; `fuel-pricing.ts:46-48`).
- Burn litres derive from hours x catalog rate and draw from the persisted tank (`src/farmbench/engine/machinery-system.ts:414-432`; `machinery.ts:1621-1652`).
- Burn value uses `deliveredFuelPriceCentsPerL` (`src/farmbench/engine/scheduler/index.ts:2042-2084`; `machinery.ts:1439-1450`).
- Fuel deliveries post `prepaid_expenses`/`cash` and arrive as a unique diesel lot under `deliverDueFuel` (`machinery-logistics.ts:1288-1367`; `src/farmbench/engine/machinery-system.ts:1146-1220`).
- Shock expiry is date-based and every live quote path passes an active-filtered list (`src/farmbench/engine/supply-shocks.ts:88-108`; `machinery.ts:1500-1509`; `src/farmbench/engine/input-market.ts:727-751`).

## Not verified

- Runtime behaviour of any refuel, burn or delivery.
- Economic share of fuel cost.
- Whether the winter-swap branch is reachable in a normal opening scenario without a deliberate full-tank state.

## Queries used

- `grep` over `src/farmbench` for: `fuel_delivery`, `supplyShockPriceMultiplier(`, `supplyShockRationingPct(`, `expireSupplyShocks(`, `quote_adjustments`, `fuelConsumptionPosting`, `machineFuelBurnL(`, `refuelTank`.
- Direct reads of `fuel-pricing.ts`, `machinery.ts`, `machinery-logistics.ts`, `machinery-system.ts`, `scheduler/index.ts`, `supply-shocks.ts`, `input-market.ts`, `market-rhythm.ts`, `fuel.json`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | D-01..D-05 and the provenance half of D-06 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

D-06's economic claim is **needs-runtime**. No prior audit finding was relied on for status; the prompt-note F-02 (silent clamp) is confirmed still open as D-03, and F-01 (unvalidated sub-floor price) is not open on the delivery path because `fuelDeliveryCostCents` now floors the base - though the burn path still lacks that floor, which is part of D-04.
