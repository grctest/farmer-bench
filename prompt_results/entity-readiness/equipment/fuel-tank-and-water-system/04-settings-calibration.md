# 4. Settings and calibration.

## Scope

Buying settings: delivery size, bulk tier chosen, delivery time. Water settings: heated trough and rotation schedule. Verify 120c/L base, 15c/L delivery, 2%@500 L and 5%@1000 L, +20c/L elevator premium and next-morning scheduling are applied by a live quote/delivery path rather than documented constants; the 5 L reserve cannot be consumed by a caller; a caller cannot self-assign a bulk discount for a small order.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| 120c/L base fallback | `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`; catalog `fuel.json` base 120; `dieselQuoteCentsPerL` uses catalog base when present | source-verified + in-process | Passes. Day-1 quote = 120 |
| 15c/L delivery fee | `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`; `fuelDeliveryCostCents` adds it to base | source-verified | Passes |
| 2%@500 L, 5%@1000 L without stacking | `FUEL_BULK_DISCOUNT_TIERS` descending loop; `fuelBulkDiscountRate` | source-verified | Passes. Discount is computed from `litres`, never caller input |
| Caller cannot self-assign a bulk discount | `scheduleFuelDelivery` derives `discountRate = fuelBulkDiscountRate(litres)` | source-verified | Passes. No discount argument exists in the schema |
| +20c/L elevator premium | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20`; `refuel` pump path | source-verified | Passes; no bulk/delivery on pump, so it cannot be gamed against the tiers |
| Next-morning scheduling with a dated activation | `nextMorning` (`day+1`, `year+1/day1`), `scheduleFuelDelivery` writes `kind:'fuel_delivery'`, `dueDay`, `dueYearIndex`; `deliverDueFuel` runs only in `morning` when due | source-verified | Passes |
| Day-365 delivery is refused (would fall in year 2) | `deliveryOutsideHorizon` → `LIMIT_REACHED` | source-verified | Passes; no stranded prepaid cash |
| 5 L reserve is not caller-consumable | `fuelBurnAgainstReserve` clamps at 5; no refuel/refuel-arg can withdraw it | source-verified | Passes. The reserve is a floor; `lowFuelReserveObservation` publishes `usableL` |
| Heated trough is a paid setting | `installTroughHeater` charges 3500c, records on `waterOps.heatedTroughs`; `stockWaterHeated` reads it | source-verified | Passes for the purchase; no recurring energy (FTW-05) |
| Rotation/water-heated paddock | `stockWaterHeated` also reads `paddock.waterHeated` and `herd.waterQuality.heated` | source-verified | Passes |
| `refuel` generated schema admits all handler args | fallback key list includes `machineId`, `machine_id`, `litres`, `source`, `grade` | source-verified | Passes |

## End-to-end trace

- **Exposed**: `refuel` (delivery size = `litres`, delivery time = next morning implicitly, source = yard/pump, grade label); `manage_water_ops` (`heater`, `trough`) and `manage_livestock` (`water`).
- **Reachable**: always in `M/A/E`; cash is the only gate on delivery and heater (`INSUFFICIENT_FUNDS` → `borrow_operating_line`).
- **Executed**: `refuel` computes the one `dieselQuoteCentsPerL` quote (catalog base → supply shock → macro), then `fuelDeliveryCostCents` adds 15 and the tier. `scheduleFuelDelivery` prepays and writes a dated item.
- **Effective**: the delivered litres land in the yard diesel lot at arrival; bulk rate is real; the 5 L floor is enforced per burn.
- **Observable**: `observation.fuel` publishes the quote, fee, elevator premium and the tier ladder. It does not publish the 2%/5% exact price for a caller-selected size (caller can compute it).
- **Settled**: one `prepaid_expenses`/`cash` posting at order time; one `inventory`/`prepaid_expenses` posting at arrival; a leak posts its once-keyed containment/cleanup.
- **Repeatable**: the same ladder and reserve apply across years; the next-morning due ordinal is persisted.

## Findings

- FTW-07 (Medium): `fuelDeliveryCostCents` floors at 120 while the quote can be lower.
- FTW-05 (Medium): heater has no recurring cost.
- FTW-01 (Critical): capacity is a constant rather than the structure.

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — the pricing ladder and reserve are live; capacity authority and post-quote floor drift are gaps.
