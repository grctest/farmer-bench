# Stage 5 — Burn accounting

**Verdict: partially functional.** Burn, uplift and reserve draw are wired with a shared delivered price, but a never-refueled machine bypasses the tank regime entirely while still being charged fuel.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | work-order completion posts through `postWorkOrderCosts`; fuel draws in the machinery Night pass | source-verified |
| Reachable | pass | any active order bound to a machine | source-verified |
| Executed | pass | `workOrderFuelBurnL` → `machineFuelBurnL` (calibration + terrain + weight + quality uplift) → `fuelBurnAgainstReserve` | source-verified |
| Effective | pass | `postWorkOrderCosts` derives diesel from `dieselQuoteCentsPerL` and posts `fuelConsumptionPosting` (F1 resolved) | source-verified |
| Observable | partial | dry/low-reserve sets drive an order pause and `FUEL_RESERVE_LOW`; no on-board consumption is visible for a tankless machine | source-verified |
| Settled/durable | partial | ledger debit `fuel`, credit `inventory` for tank machines; for tankless machines debit `fuel`, credit `cash` | source-verified |

## Trace

- Tool/action: work-order completion (`postWorkOrderCosts`), machinery Night tick.
- Handler: `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` (850), `regimeFuelUplift` (972), burn draw at 403-421.
- Engine mutation: `fuelTankL` after reserve draw; dry machines pause the order (`pauseWorkOrder(..., 'operator', ...)` path at 524+).
- Scheduler/Night caller: `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (2131) called from the run loop (~2568).
- Persisted state/invariants: tank never below 5 L; wear skipped on a dry tick.
- Observation/alert: `FUEL_RESERVE_LOW`; dry-order pause is observable through order status.
- Ledger/NAV: `fuelConsumptionPosting` (`machinery.ts:1329`) debits `fuel` at `deliveredFuelPriceCentsPerL` and credits `inventory`; machinery NAV unchanged by burn.
- Exact symbols: `machineFuelBurnL` (1536), `machineWeightFuelUpliftPct` (1304; live in `regimeFuelUplift` at machinery-system.ts:995), `fuelBurnAgainstReserve` (1477).

## Notes

- Weight uplift is not a dead helper: `regimeFuelUplift` folds it into the Night burn (machinery-system.ts:995-1002), and `quotedBurnWithWeightL` (machinery.ts:2642) is used by the configure quote (machinery-configure.ts:663).
- FL-5: if `machine.fuelTankL === undefined`, the machinery tick computes no burn and no dry pause (machinery-system.ts:381-421), yet the scheduler still computes `workOrderFuelBurnL` and posts cash-paid fuel (`postWorkOrderCosts` fallback branch). A machine that is never refueled can therefore work forever without a tank, reserve or stall.
