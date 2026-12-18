# Gate 3 - Progressive and bounded

**Verdict: PARTIAL.** Wear, fuel, service, breakdown, cold exposure, storm/flood and construct condition all move in bounded steps with explicit clamps. The overload wear uplift never reaches persisted wear, and spill/injury progression has no live writer.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | Work orders (`start_work_order`, `activate_work_order`), `configure_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `register_infrastructure_asset`, `inspect_infrastructure_asset` |
| Registration/availability predicate | Phase gates plus handler predicates; work is refused when the bound machine is grounded, laid up, undelivered, overdue for service, below the fuel reserve, or cold-start-blocked |
| Handler | `createOperationWorkOrder`; `activateOperationWorkOrder`; `configureMachineToolEntry`; `refuelToolEntry` |
| Engine mutation | `applyMachineWear` (condition, engineHours, mud fields), fuel draw (`fuelBurnAgainstReserve`), `runScheduledMaintenance`, `applyMachineColdExposure`, `applyStructureWeatherDamage`, `applyMachineStormDamage`, `applyFloodAssetExposure`, `applyStructureConstruction`, `applyInfrastructureConstruction` |
| Scheduler/Night caller | `runScheduler`; `createMachinerySystem` night pass; `runNightAutomations` |
| Persisted state | condition, engineHours, fuelTankL, service/odometer clocks, `coldExposureCount`, `stormDamagePct`, `failed` flags, structure/asset condition |
| Observation/alert | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MACHINE_COLD_EXPOSURE`, `MACHINE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`, `FUEL_RESERVE_LOW`, infrastructure due/failure notices |
| Recovery action | repair/service/refuel/inspect/repair asset/construct rework |
| Buyer/disposal gate | Condition and hours feed sale/auction quotes |
| Ledger/NAV settlement | Wear debit = hours x 100c; fuel debit at delivered diesel price; service/repair quote; NAV from recorded resale |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineColdExposureLossPct`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Evidence class | source-verified |

## Bounds and clamps

| Quantity | Bound | Source |
|---|---|---|
| Wear per pass | `min(5, hours x wearFactor x 0.1 x weather x (1 + overloadUplift))` | `applyMachineWear` |
| Weather wear | mud x2.5, frozen x1.6, forced work x1.5, freezing cold x4 multiplier | `weatherWearMultiplier`, `COLD_WEAR_MULTIPLIER` |
| Breakdown hazard | standalone cap 0.25; neglect/cold total cap 0.6 | `breakdownHazard`, `machineBreakdownProbability` |
| Cold exposure | max 8 points/night, 6 charged nights/machine-year, attenuating 1/(1+0.25n) | `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` |
| Fuel reserve | 5 L floor (`FUEL_TANK_RESERVE_L`); dry tank pauses the order | `fuelBurnAgainstReserve` |
| Service | 100 h or 500 km | `MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM` |
| Overload ratio | clamped 0..2 in the gate; uplift clamped 0..1 | `constructAttachmentGate`, `loaderOverloadWearUpliftPct` |
| Tip hazard | clamped 0..1 | `loaderTipHazardPct` |
| Construct gain | 10 points per order, condition capped at 100 | `CONSTRUCT_CONDITION_GAIN_PCT`, `applyStructureConstruction`, `applyInfrastructureConstruction` |
| Storm/flood | 40% storm cap; 15% flood + 10% runoff bonus | `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` |

## Progressive behavior

- **Progressive and live:** engine hours and condition on the loader and on the working attachment; fuel draw only from a bound power unit; service overdue after 100 h; cold exposure each freezing night; breakdown roll each worked tick; storm/flood writes; infrastructure condition loss on inspection failure.
- **Not progressive:** overload uplift - `applyMachineWear` accepts `loadT`/`ratedLoadT`, but its three live callers (`machinery-system.ts` lines 497 and 518, plus livestock/inputs paths) pass neither, and `constructAttachmentGate` refuses overload before it can be priced. `loaderOverloadWearUpliftPct` is therefore only exercisable as a pure function.
- **Not progressive:** spill condition/loss - no caller writes `machine.spill`.
- **Progressive upward:** construct condition is a repeatable +10 per new work order until 100; bounded per asset but not per year.

## Positive/negative scenarios

- Positive: 20 worked loader hours at condition 50 drop condition by at most the 5-point per-pass clamp and raise `engineHours` by 20, with the ledger wear debit exactly `20 x 100c` plus weather multiplier.
- Negative: a dry 70 L loader pauses the order at the 5 L reserve (`FUEL_EMPTY`) and does not accrue wear on that tick.
- Negative: after 100 h the order is refused `DUE_SERVICE` until Night service or `schedule_maintenance` charges the quote.
- Negative (gap): an order with `actualLoadT` 2.0 against `ratedLoadT` 1.5 is refused, so `loaderOverloadWearUpliftPct` returns 0 in every persisted path.
