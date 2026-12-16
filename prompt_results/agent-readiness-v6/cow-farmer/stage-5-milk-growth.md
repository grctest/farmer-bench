# Stage 5 - Milk and growth

Goal: collect milk, gate on parlor/robotic milker, apply Wood's lactation curve, price components/SCC, cool the tank, dump when the cold chain fails; beef growth reads.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock action=collect|set_milking|dry_off`, `manage_dairy action=get_dairy_status|cool_tank|service_cooler`, growth reads | committed-artifact |
| Reachable | pass | dairy collection requires a delivered parlor or serviced robotic milker; tank capacity `BULK_TANK_CAPACITY_L` | committed-artifact |
| Executed | pass | `dairyTankTick` on Night via `nextTankTempC`; `dailyMilkKg` evaluates the published Wood curve; `headWeightedTankTempC` feeds `bulkTankObservation` | source-verified (symbols) |
| Effective | **partial** | the tank/SCC/dump gates change the collected lot, but milk settles on the catalog base price of 42 c/lb (`src/farmbench/catalog/data/products/livestock.json:67-76`); the calibrated Class III base only produces settlement multipliers through `milkComponentPricing` | source-verified (catalog price), committed-artifact (multiplier role) |
| Observable / recoverable | pass | `tankDumpNotice`, dairy status (COW-02 resolved), `milkOutletBlock` names the block once for processor and alternates | committed-artifact |
| Settled / durable | pass | bulk-tank occupancy is derived in litres from unsold milk plus herd buckets, so a sale frees space | committed-artifact |

## Trace

- Tools: `manage_livestock collect/set_milking/dry_off`, `manage_dairy get_dairy_status/cool_tank/service_cooler`.
- Owner symbols: `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`, `#shouldDryOff`, `#milkComponentPricing`, `#headWeightedTankTempC`; `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY`, `#woodLactationYieldLbPerDay`, `#dairyDryOffDue`.
- Night caller: dairy tick in the livestock system; `insuranceBillingNight` unrelated.
- Persisted state: herd `lactationDay`, milk bucket, tank temperature; inventory milk lots.
- Invariants: non-negative quantities, tank occupancy in litres.
- Observation/alert: tank dump notice, dry-off alert.
- Ledger/NAV: milk lot value; sale cash.

## Findings

- **COW-02 (Medium)** dry-off alert fires at day 305 but dry-off is applied at day 245 (see `findings-and-fixes.md`).
- **COW-03 (Medium)** milk price authority is the catalog 42 c/lb anchor, not the calibrated Class III base (see `findings-and-fixes.md`).
