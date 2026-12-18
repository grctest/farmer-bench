# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `refuel` draws from the 2,000 L yard tank with a 5 L reserve | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L = 2000`, `#FUEL_TANK_RESERVE_L = 5` (lines 1394, 1400); `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (order 73) | source-verified | Pass |
| `dieselQuoteCentsPerL` quotes the catalog diesel base (120¢ fallback) with shocks/macro | `machinery.ts#dieselQuoteCentsPerL` (lines 1424–1455); `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L = 120` | source-verified | Pass |
| `deliveredFuelPriceCentsPerL` adds 15¢/L and the 2%/5% bulk tiers (500/1,000 L) | `machinery.ts#deliveredFuelPriceCentsPerL` (lines 1378–1389); `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate` | source-verified | Pass |
| Elevator pump adds 20¢/L | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20` (line 1397); refuel pump branch lines 918–989 | source-verified | Pass |
| Fuel outage gates the job with an actionable refuel path | `machinery-system.ts` dry-tank pause (lines 511–517, 588–599) and `src/farmbench/engine/observe.ts` `FUEL_RESERVE_LOW` alert with `enablingTool: refuel` (line 301) | source-verified | Pass |
| Litres and cents are integers; no caller-controlled price | refuel handler `Number.isSafeInteger(litres) && litres > 0` (lines 808–811); caller `grade` echoed in `ignoredArgs`; price from `dieselQuoteCentsPerL` | source-verified | Pass |
| 5 L/h from the loader's 70 L tank | catalog row; `machinery.ts#machineFuelBurnL`, `#defaultFuelCapacityL` (loader → 70) | source-verified | Pass |
| `refuel` is exposed exactly once | `refuelToolEntry` in `src/farmbench/tools/registry/machinery-logistics.ts`, spread into `TOOL_REGISTRY` | source-verified | Pass |

## Complete loop trace

- **Exposed.** `refuel` (order 73, phase `M/A/E`, domain `machinery`) is a single registry entry with a generated closed schema from `COMMON_TOOL_ARG_KEYS`/fallbacks. `get_machinery_status` and `get_observation.fuel` expose tank litres, reserve and low-reserve alerts.
- **Reachable.** `refuel` requires an owned machine id (`UNKNOWN_ID` otherwise), a positive safe-integer litre count, a `source` of `yard` or `pump`, and enough cash for a pump buy or a yard shortfall delivery. Implements with `fuel_capacity_l === null` are refused with `POWER_UNIT_REQUIRED`; the loader has a stamped 70 L tank.
- **Executed.** The handler quotes diesel once from catalog/supply-shock/macro state, then: pump path charges `fill × (dieselCentsPerL + 20)` and posts `fuel_expense`/`cash`; yard path consumes diesel lots FIFO (`consumeDiesel`), stamps the machine's `fuelTankL` via `refuelTank(0, tankBefore + fromYard, capacity)`, and schedules a next-morning delivery for any shortfall using `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` (15¢/L + bulk tier). Ungraded lots are refused with `VALIDATION_ERROR`/`get_inventory`; mixed yard stock never stamps winter grade.
- **Effective.** Tank litres rise within the 70 L capacity and 5 L reserve; `winterDiesel`/`coldStartRiskPct` reflect the grade actually drawn; cash decreases by exactly the quoted cost; inventory lot quantities/values are debited; a delivery appears in `state.scheduled` with an `inventoryLotId` and settles at Night (`deliverDueFuel` in machinery-system.ts line 268).
- **Observable and recoverable.** Codes: `VALIDATION_ERROR`, `UNKNOWN_ID`, `POWER_UNIT_REQUIRED`, `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS` (`borrow_operating_line`), `LIMIT_REACHED` (day-365 horizon), `PREVIEW_ONLY` (dry run). Low fuel is announced pre-emptively via `FUEL_RESERVE_LOW`; a dry tank pauses the bound order with `machine refuel — tank dry` and names `refuel`.
- **Settled and durable.** `postLedgerEntry` posts balanced entries; `finance.cashCents` is recomputed from the ledger (`accountBalanceCents`); scheduled fuel deliveries are persisted and idempotent by id; post-invoke invariants run on the returned state.
- **Repeatable and economical.** Partial refills accumulate up to capacity; repeat calls on a full tank return `TANK_FULL`; a second season begins with the persisted tank state. Bulk tiers are deterministic by delivered litres, never by caller label. No runtime probe was performed; integer/cents discipline is source-verified.

**Bottom line:** The 5 L/h × 70 L loop, yard reserve, delivered/bulk/pump pricing and outage recovery are all wired and caller-proof.
