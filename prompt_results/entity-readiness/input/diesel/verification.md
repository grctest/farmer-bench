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
- source-verified: DIE-01 … DIE-04, NEW-01.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Fixed setup for any future runtime probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

### Re-verified (source-verified)
- DIE-01: `fuelLotOutletGate` callers are still only sale/collateral/insurance (`market-channels.ts:631`, `lender.ts:210`, `insurance.ts:89`); `consumeDiesel` (`machinery-logistics.ts:1321-1354`) never runs the gate and neither does machine refuel (`:899-904,986-991`).
- DIE-02: `refuelTank` returns a bare number unless `withResult === true` (`machinery.ts:621-627`); both tool callers omit the flag.
- DIE-03: `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` at `fuel-pricing.ts:52`.
- DIE-04: catalog provenance remains `low` confidence (`src/farmbench/catalog/data/products/fuel.json:16-20`); economic attribution still needs a fixed-seed run.

### New
- NEW-01 (High): caller `grade: 'winter'` sets `winterDiesel` without checking the lot grade (`machinery-logistics.ts:785-792,905,934,992-994`); delivered lots carry no `fuelGrade` (`machinery-system.ts:1130-1141`) and `coldStartFailureRisk` trusts the boolean (`machinery.ts:1494-1500`).

### Not re-verified
- Runtime behaviour of a full refuel/burn delivery cycle (no authorized probe).
- Economic attribution of fuel pricing (needs a fixed-seed 365-day season).

### Queries used
- `grep` over `src/farmbench` for: `fuelLotOutletGate`, `fuelLotExitGate`, `consumeDiesel`, `refuelTank(`, `fuelGrade`, `winterDiesel`, `fuel_delivery`, `pendingFuelLitres`, `scheduleFuelDelivery`.
- Direct reads of `fuel-pricing.ts`, `machinery.ts`, `machinery-logistics.ts`, `machinery-system.ts`, `supply-shocks.ts`, `fuel.json`.

### Evidence-class summary (enhancement pass)

| Class | Count |
|---|---|
| source-verified | DIE-01..DIE-04 and NEW-01 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new.
