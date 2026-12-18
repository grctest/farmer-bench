# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional** (one Low observability finding noted below). Evidence classes: `source-verified` (fuel math, reserve gate, live ledger), `committed-artifact` (pricing constants). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel`, `order_fuel`/input-order tools registered once, provider-visible. |
| Reachable | PASS | Dry tank pauses the order and the `refuel` tool is available in `M/A/E`; 5 L reserve from persisted tank. |
| Executed | PASS | `machineFuelBurnL`, `fuelBurnAgainstReserve`, `dieselQuoteCentsPerL` are live callers in scheduler/Night. |
| Effective | PASS | Litres, cents, tank level and order status change from state-derived truth. |
| Observable and recoverable | PARTIAL (Low) | Dry pause reason discloses refuel; low-reserve notice says "refuel" but lacks a structured `enablingTool: 'refuel'` field. |
| Settled and durable | PASS | `postLedgerEntry` balanced fuel/inventory (or cash); post-call invariants. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `refuel` (`machinery-logistics.ts:799`), input/fuel ordering (`machinery.ts#dieselQuoteCentsPerL`). |
| Schema | `machineId`, integer `litres > 0`, `source: yard|pump`, `grade` request (echoed as ignored). |
| Registration / availability | Domain `machinery`, phase `M/A/E`, provider-visible. |
| Handler | `refuel.invoke` quotes through `dieselQuoteCentsPerL`, enforces lot exit gate, `refuelTank` caps at capacity. |
| Engine mutation | `fuelBurnAgainstReserve(machine.fuelTankL, burnL)` (machinery.ts:1493) clamps burn to litres above the 5 L reserve and flags `dry`. |
| Scheduler / Night caller | `createMachinerySystem.run` (lines 402–530) computes `terrainFuelUplift`, `machineFuelBurnL`, `fuelDraw`; dry orders paused at lines 589–597; `applyFuelReserveNotices` at 2313. |
| Persisted state / invariants | `machine.fuelTankL`, `state.finance.cashCents`, ledger; `assertStateInvariants`. |
| Observation / alert | `FUEL_RESERVE_LOW` notice, `lowFuelReserveObservation` (`fuelTankL`, `reserveL`, `usableL`, `lowReserve`); `get_action_capacity` reports `fuel-buffer` governing constraint. |
| Ledger / NAV settlement | Scheduler posts `fuel` debit and `inventory`/`cash` credit; `fuelDeliveryCostCents` adds 15¢/L with 2% at 500 L and 5% at 1,000 L. |

## Entity-specific checks (all source-verified)

- **No seed/grain buffer:** `row_hoe` has `grain_tank_bu: null`, `fuel_capacity_l: null`; diesel governs via the tractor's `fuelTankL` once refuelled.
- **Diesel 120¢/L + 15¢ delivery + bulk:** `DIESEL_PRICE_CENTS_PER_L = 120` fallback in `machinery.ts#dieselQuoteCentsPerL`; `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`; `FUEL_BULK_DISCOUNT_TIERS` = 1,000 L → 5%, 500 L → 2%, no stacking (`fuel-pricing.ts`).
- **5 L reserve before the order starts:** `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` sets `dry = requested > usable` and the scheduler pauses the order with reason `machine refuel — tank dry` rather than completing it; the machine accrues no wear/hours on the dry tick.
- **Condition/hours/service/weather scale capacity:** `machineWorkRateFactor(condition)` multiplies productive hours in `scheduler/index.ts:1111`; `applyMachineWear` scales by weather; `machineHoursUntilService` gates service. Width 6.1 m and speed give the base `areaRateAcH`.
- **Partial field stops at stored boundary:** `advanceWorkOrder`/coverage masks (`work-orders.ts`, `zone-commit.ts`) commit acres-exact progress; a dry or grounded pause keeps completed coverage, no half-applied duplicate.
- **Empty tank queues refuel:** the order is paused (not silently completed); `refuel` is the recovery tool, and a resumed order re-validates through the scheduler.

## Findings

- **RH-DRY-ENABLER (Low, open)** — the dry-tank pause reason ("machine refuel — tank dry") and `FUEL_RESERVE_LOW` notice do not carry a structured `enablingTool: 'refuel'`, unlike grounded (`repair_machine`) and structural-break notices. Exact fix and regression scenarios in `findings-and-fixes.md`.

Back to the [pack index](README.md).
