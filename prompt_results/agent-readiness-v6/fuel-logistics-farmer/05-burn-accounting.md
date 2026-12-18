# Stage 5 — Burn accounting

**Stage verdict: Partially functional.** Work-order hours produce a burn that includes calibration, terrain and live weight uplift; `fuelBurnAgainstReserve` draws only above the 5 L floor and stalls a dry order; the machinery tick runs and pauses work. Two defects remain: the ledger prices *requested* litres rather than applied litres, and the burn posting credits `inventory` after refuel already expensed/credited the same litres.

## Trace

| Gate | Current implementation | Exact symbol | Class |
|---|---|---|---|
| Work-order hours | `runScheduler` → `workOrderFuelBurnL` from progressed hours, field/weather, traffic override and tillage factor | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~2528–2567), `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | source-verified |
| Burn formula | `machineFuelBurnL(hours, rate, calibrationUplift, terrainUplift, qualityUplift)` with 2-decimal rounding | `src/farmbench/engine/machinery.ts#machineFuelBurnL` | source-verified |
| Terrain / weight / quality uplift | `regimeFuelUplift` folds calibration + `machineWeightFuelUpliftPct` + `fuelQualityUpliftPct` + deep-till; `machineWeightFuelUpliftPct` capped at 0.15 and has a live caller | `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` (~978–1018); `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct` | source-verified |
| Reserve draw | `fuelBurnAgainstReserve` returns `appliedBurnL`, `tankAfterL`, `dry`, `lowReserve`; never goes below 5 L | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` | source-verified |
| Scheduler / Night caller | `createMachinerySystem` burns and applies wear for active orders with `lastProgressTick === clock.ticks`; `applyYardTankLeak` runs at Night | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (~278–529), `#applyYardTankLeak` | source-verified |
| Dry-order pause | `pauseWorkOrder(order,'operator','machine refuel — tank dry',...)` | `machinery-system.ts` (~511–516, ~588–600) | source-verified |
| Cost posting | `postWorkOrderCosts` derives quote from `dieselQuoteCentsPerL`, posts through `fuelConsumptionPosting` when `machine.fuelTankL !== undefined`, else one cash credit | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (~2127–2204) | source-verified |
| Requested-vs-applied mismatch | `postWorkOrderCosts` receives `workOrderFuelBurnL(...)`, not `appliedBurnL` from the machinery tick | `scheduler/index.ts` (~2556–2577) vs `machinery-system.ts` (~413–420) | source-verified |
| Contamination stamp | `fuelQualityUpliftPct` reads machine stamp; `stampMachineFuelQuality` has **no caller**; `refuel`'s yard draw does not call `fuelLotExitGate` | `src/farmbench/engine/machinery.ts#stampMachineFuelQuality`, `#fuelQualityUpliftPct`; grep of `src/farmbench` | source-verified |
| Ledger | Burn debits `fuel`, credits `inventory` at delivered price; pump refuel had debited `fuel_expense`/credited cash; yard refuel had debited `fuel_expense`/credited `inventory` | `src/farmbench/engine/machinery.ts#fuelConsumptionPosting`; `machinery-logistics.ts` (~932–948, ~1080–1098) | source-verified |
| NAV / buckets | NAV inventory uses lot values; ledger inventory/P&L drift is therefore visible in balance-sheet/financial-report tools but not in the NAV inventory bucket | `src/farmbench/engine/scoring.ts#collectRawSums`; `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Weight uplift has a live caller in burn | source-verified | `machinery-system.ts#regimeFuelUplift` (~1002–1016) |
| A machine without `fuelTankL` skips the draw and dry pause | source-verified | `machinery-system.ts` (~413–416) — mitigated at refuel by `POWER_UNIT_REQUIRED` for catalog-null tanks |
| Burn cost uses requested litres, so a partially applied dry burn is charged in full | source-verified | `scheduler/index.ts` (~2556–2577) |
| One litre bought at the pump is expensed at `fuel_expense`, then again at `fuel` on burn; `inventory` is credited with no matching debit | source-verified | `machinery-logistics.ts` (~932–948) + `machinery.ts#fuelConsumptionPosting` |
| Both postings are individually balanced, so `assertLedgerBalanced` still passes | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Day-365 / horizon persistence is not probed | not re-probed | no dispatcher probe per operator instruction |

## Open findings touching this stage

- **FL-01 (Critical)** — double expense and double inventory credit.
- **FL-04 (Medium)** — requested vs applied litres.
- **FL-05 (Medium)** — dead contamination stamp and absent burn exit gate.

## Verdict

Executed/effective (tank physics): **pass**. Ledger consistency: **fail** (FL-01). Cost accuracy on dry partial burns: **partial** (FL-04). No economic claim.
