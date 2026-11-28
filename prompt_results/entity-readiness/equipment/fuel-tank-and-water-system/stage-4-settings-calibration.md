# Stage 4 — Settings and calibration

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel` (litres, delivery time), `manage_water_ops` (heated trough / rotation) | source-verified |
| Handler | `machinery-logistics.ts#scheduleFuelDelivery:888`; `dieselQuoteCentsPerL:1152` | source-verified |
| Engine mutation | `fuel-pricing.ts:4-24` (120¢/L base, 15¢/L fee, 2%@500, 5%@1000); `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:1118`; `nextMorning` (`:833`) | source-verified |
| Reserve | `FUEL_TANK_RESERVE_L:1121` | source-verified |
| Observation / ledger | `observe.ts:2377`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 120¢/L + 15¢/L + tiers + premium applied by live quote | `dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-24`; `:1118` | source-verified | Effective | PASS |
| Next-morning scheduling | `nextMorning` via `scheduleFuelDelivery:888` | source-verified | Executed | PASS |
| 5 L reserve cannot be consumed by caller | `machinery.ts:1232` | source-verified | Effective | PASS |
| Caller cannot self-assign bulk discount | `fuelBulkDiscountRate` from litres, not label | source-verified | Reachable | PASS |
| Heated trough / rotation live | `livestock-reserves.ts:100`; `grazing.ts` | source-verified | Effective | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
