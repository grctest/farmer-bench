# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional.** Field hours, hours, operator slots and fuel cash costs are real; but capacity is computed from caller-controlled width/speed defaults (not the catalog 4.6 m), only one machine is bound per order, and the catalog's null-capacity implement can be given a phantom 100 L tank by `refuel`. Runtime not re-probed.

## Persona trace

The agent expects the 4.6 m width and 150 hp draft to set acres/day, operator hours and 150 hp tractor diesel at 120¢/L + 15¢/L with bulk tiers and a 5 L reserve, with no phantom cultivator fuel and no fuel burned on a queued/untrafficable job.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `start_work_order` keys `implementWidthM`/`speedKmh`/`machineId`/`operatorId` (`input-schema-fallbacks.json:start_work_order`); `refuel` keys `machineId`, `litres`, `source`, `grade` (`machinery-logistics.ts:182-472`); `get_action_capacity` (`scheduler.ts:175-266`) | source-verified | Exposed | Pass |
| Registration / availability predicate | `refuelToolEntry` at `registry.ts:169` via `machineryToolEntries`; `start_work_order` at `:133`; both M/A/E; no prerequisites | source-verified | Exposed / Reachable | Pass |
| Handler | `createOperationWorkOrder` sets `implementWidthM: numberArg(input,'implementWidthM',6)`, `speedKmh: numberArg(input,'speedKmh',6)`, `baseEfficiency:0.8` (`registry-work-orders.ts:316-326`); `refuel.invoke` resolves capacity (`:240-243`) and posts cost (`:261-470`) | source-verified | Executed | Pass |
| Engine mutation | `planOperation` (`physics.ts:33-101`) derives `passes`, `distanceKm`, `areaRateAcH` from those args; `runScheduler` multiplies productive hours by `machineWorkRateFactor` (`scheduler/index.ts:598-620`) and advances acres; `workOrderFuelBurnL` (`machinery-system.ts:432-455`) burns hours × rate with calibration/terrain uplift | source-verified | Effective | Fail (FC-05, FC-14) |
| Scheduler / Night caller | `postWorkOrderCosts` (`scheduler/index.ts:1211-1254`) posts `fuel` debit and `cash` credit at `deliveredFuelPriceCentsPerL` (`:1203-1209`): 120¢/L + 15¢/L with `fuelBulkDiscountRate` tiers 2% @500 L / 5% @1,000 L (`fuel-pricing.ts:4-23`); `fuelRateLPerHour` falls back to 12 L/h for tillage (`machinery-system.ts:378-398`); reserve 5 L (`machinery.ts:819`, `fuelBurnAgainstReserve :912-932`) | source-verified | Effective | Pass (pricing) / Fail (phantom tank) |
| Persisted state + invariants | `WorkOrderState.areaRateAcH`/`totalDistanceKm` (`work-orders.ts:301-303`); `MachineState.fuelTankL/fuelCapacityL` (`land-state.ts:56-57`); starting cultivator has neither because `fuelCapacityFor` returns null (`scenario.ts:348,365-371`); `refuel` manufactures `defaultFuelCapacityL('tillage')=100` L (`machinery.ts:953-968`) | source-verified | Settled | Fail (FC-06) |
| Observation / alert | `lowFuelReserveObservation`/`FUEL_RESERVE_LOW` notice (`machinery.ts:877-905`; `machinery-system.ts:923-952`); `get_machinery_status` `usableFuelL`, `inFuelRegime`, `setupHint` (`machinery.ts:260-275`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | Fuel delivery posts `prepaid_expenses`/`cash` (`machinery-logistics.ts:563-575`); work-order fuel posts `fuel`/`cash` once per progressed order (`scheduler/index.ts:1577-1585`) | source-verified | Settled | Pass |
| Exact switch/travel truth | `ATTACH_SWITCH_HOURS=0.5`, `SWITCH_TRAVEL_KMH=8` (`machinery.ts:431-436`); `checkMachineConfigure` returns `switchKm = switchHours*8` (`:514-523`); attach time is not deducted from field hours (FC-12) | source-verified | Effective | Fail (FC-12) |

## Full trace

1. **Public tool/action + schema**: capacity arguments are caller-supplied; `refuel` is the only path that puts fuel on a machine.
2. **Registration/availability**: all tools exposed once; no prerequisites hidden.
3. **Handler → engine mutation**: order plan uses 6 m / 6 kph defaults, not catalog 4.6 m; productive hours shrink with bound-machine condition (at condition 60 → ~0.867) and operator fatigue slip.
4. **Scheduler/Night caller**: work-order fuel cost uses 120+15¢/L with bulk tiers and shock multiplier; the machinery tick draws physical litres from a tank only if `fuelTankL` exists. Non-trafficable queued orders are skipped and therefore burn no fuel.
5. **Persisted state/invariants**: `areaRateAcH`/`distanceKm` persist on the order; tank litres persist on the machine; 5 L reserve is enforced in `fuelBurnAgainstReserve`.
6. **Observation/alert**: reserve/low-fuel notices and status readouts disclose the regime.
7. **Ledger/NAV**: fuel cash posts once per progressed order; no double cash leg.
8. **Evidence class**: all `source-verified`.

## Gate assessment

Exposed/Reachable/Executed Pass; Effective **Fail** (FC-05/FC-06/FC-14); Observable Pass; Settled Pass (pricing) but Fail on phantom tank (FC-06); Repeatable not re-probed. The implement is tractor-drawn (`fuel_capacity_l: null`), so any cultivator fuel burn from `refuel` is a fabricated regime, not the tractor's 150 hp diesel burn.
