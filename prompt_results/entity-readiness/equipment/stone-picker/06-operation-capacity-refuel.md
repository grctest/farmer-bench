# Stage 6: Operation, capacity, buffers and refuel

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe. The picker has no seed/grain buffer; the tractor's diesel and 5 L reserve govern the pass.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel`, `get_machinery_status`, `get_action_capacity`, `start_work_order` registered |
| Reachable | PASS | pre-flight fuel gate, cash/bulk quote checks, state-derived capacity |
| Executed | PASS | Night machinery pass draws fuel against reserve and pauses dry orders |
| Effective | PASS | 120¢/L + 15¢ delivery, 2%/5% bulk, 5 L floor, weather/condition-scale burn |
| Observable and recoverable | PASS | `FUEL_RESERVE_LOW` notice, `FUEL_RESERVE_INSUFFICIENT` with `enablingTool: 'refuel'` |
| Settled and durable | PASS | diesel costs posted once via ledger; tank litres persisted and invariants checked |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; source arithmetic only |

## Complete trace

- **Public tools/schema:** `refuel` (`tools/registry/machinery-logistics.ts` line 799) with `machineId`, `litres`, grade/stamp inputs; `start_work_order` (`registry-work-order-activation.ts`); `get_action_capacity` reports implement-governed pace.
- **Registration/availability:** all provider-visible; `refuel` requires a fuelled power unit (`POWER_UNIT_REQUIRED` line 890), cash for the quote (`INSUFFICIENT_FUNDS` line 924), and tank space (`TANK_FULL`/`TANK_CAPACITY` lines 907/1004).
- **Pricing math (source-verified):**
  - `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` (`engine/fuel-pricing.ts` lines 22–24); `deliveredFuelPriceCentsPerL` (machinery.ts line 1378) multiplies `(120+15)` by `(1 − bulkRate)`; `FUEL_BULK_DISCOUNT_TIERS` = 2% at 500 L, 5% at 1,000 L (fuel-pricing.ts lines 16–19). `dieselQuoteCentsPerL` (machinery.ts line 1424) layers catalog base, supply shocks and macro movement.
  - `FUEL_TANK_RESERVE_L = 5` (line 1400); `lowFuelReserveObservation` (line 1470) computes `usableL = max(0, tank − 5)`; `fuelBurnAgainstReserve` (line 1493) caps burn at usable litres and flags `dry` when requested burn exceeds it.
  - `machineFuelBurnL(hours, rate, calibrationUplift, terrainUplift, qualityUplift)` (line 1552) scales burn by all uplifts. For the opening 75 hp tractor: 7 L/h × 135¢/L ≈ 945¢/h; 3 ac/h → ≈315¢/ac (plus terrain/calibration uplift).
- **Handler/gates:** `start_work_order` pre-flight (lines 961–996) projects a work session (`FUEL_PREFLIGHT_SESSION_HOURS`), computes `workOrderFuelBurnL`, and refuses with `FUEL_RESERVE_INSUFFICIENT` + `enablingTool: 'refuel'` when burn > usable. The Night machinery pass resolves tank draw before wear (lines 410–420); a dry draw pauses the order "machine refuel — tank dry" (lines 511–517, 588–600) and `applyFuelReserveNotices` posts `FUEL_RESERVE_LOW` once (lines 2313–2341). A dry tick does **not** accrue wear or engine hours (comment lines 410–412).
- **Scheduler/Night caller:** `scheduler/index.ts#postWorkOrderCosts` posts fuel/wear with `dieselQuoteCentsPerL` and `weatherWearMultiplier` (lines 2568–2577); `createMachinerySystem` handles on-machine tank draw.
- **Persisted state/invariants:** `machine.fuelTankL`, `machine.winterDiesel`, ledger `fuel`/`cash` accounts, work-order `pausedReason`; invariants after invoke/tick.
- **Observation/alert:** `get_machinery_status` reports `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `fuelReserveL`, `setupHint` (registry/machinery.ts lines 727–747).
- **Ledger/NAV settlement:** `fuelConsumptionPosting` (`machinery.ts` lines 1345–1374) debits `fuel` and credits `inventory`; refuel posts fuel/cash once.

## Entity-specific checks

- 120¢/L + 15¢ delivery and bulk 2% at 500 L / 5% at 1,000 L — **PASS**.
- 5 L reserve enforced before the order starts — **PASS** (pre-flight gate + reserve math).
- Condition, `machineHoursUntilService` and weather scale rate/engine-hour accrual — **PASS** for the power unit and for the picker's *wear*; the picker's condition is not a rate input (see ST-RATE-IMPLEMENT, Stage 3).
- Partial field stops at the stored boundary — **PASS**: work orders carry `acres`/zone boundaries and `advanceWorkOrder` caps progress (`scheduler/work-orders.ts` lines 1168–1184); no whole-field overrun.
- Empty tank queues refuel rather than silently completing — **PASS**: dry pause + notice + `enablingTool: 'refuel'` (note the pause notice's remedy is free text; tracked as Low ST-HINT).

## Findings

Stage-specific Low observation folded into [ST-HINT](findings-and-fixes.md#st-hint--some-stone-picker-refusalsalerts-omit-an-explicit-enablingtool-field).

## Resolved since prior audit

No prior stage-6 finding.

Back to the [pack index](README.md).
