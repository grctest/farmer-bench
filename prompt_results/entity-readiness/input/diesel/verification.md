# Verification — diesel

## Fixed evidence setup
- Seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**.

## Verified (source-verified)
- `diesel` catalog row at 120c/L with delivery/pump adjustments (`catalog/data/products/fuel.json:5-21`).
- One shared quote: catalog base → active shock multiplier → macro coupling (`engine/machinery.ts:1329-1360`).
- Volume-only bulk tiers and cost formula with a base floor (`engine/fuel-pricing.ts:14-55`).
- Machine tank space check, yard 2,000 L cap, and 5 L reserve (`tools/registry/machinery-logistics.ts:844-862,1267-1286`; `engine/machinery.ts:1297-1298,1399-1419`).
- Active-only shock expiry for quote and rationing (`engine/supply-shocks.ts:80-154`).
- The shared fuel-lot exit gate is called only for sale, collateral and insurance, not burn (`market-channels.ts:631`, `lender.ts:210`, `insurance.ts:89`; absent in `machinery-logistics.ts:1321-1354`).

## Not verified
- Runtime behaviour of a full refuel/burn delivery cycle.
- Economic attribution of fuel pricing.

## Queries used (rg patterns)
- `fuelDeliveryCostCents|fuelBulkDiscountRate|dieselQuoteCentsPerL|refuelTank\(|TANK_OVERFILL|buy_fuel|deliver_fuel|fuel_delivery`
- `refuelTank|fuelReserve|tankCapacity|FUEL_TANK_RESERVE_L`
- `supplyShockRationingPct|activeSupplyShocks|supplyShockPriceMultiplier`
- `fuelLotOutletGate|fuelLotExitGate`
- `export function consumeDiesel`

## Evidence-class summary
- source-verified: DIE-01 … DIE-04.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
