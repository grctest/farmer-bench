# Stages 7–10: operation/capacity/refuel, wear/service, repair, lay-up/cold start

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 7 operation | Stage 8 wear/service | Stage 9 repair | Stage 10 lay-up/cold |
|---|---|---|---|---|
| Public tool/action | `refuel`; work order | Night; `repair_machine` | `repair_machine` | `lay_up_machine` |
| Registration & availability | tractor + cutter bound | machine in fleet | repair entries | `machinery-logistics.ts:1394` |
| Handler | `machineFuelBurnL` | `applyMachineWear` | `repairQuoteCents` | `applyMachineLayUp` |
| Engine mutation | tank draw; cooler lots | condition/hours | condition/hours | stored state |
| Scheduler/Night | `machinery-system.ts:414` | unconditional Night | downtime | Night exposure |
| Persisted state | `fuelTankL`; cooler | `lastServiceEngineHours` | `condition` | `layUpYearIndex` |
| Observation/alert | reserve alert | service due | repair quote | `MACHINE_COLD_EXPOSURE` |
| Ledger/NAV | fuel/inventory | resale recompute | repairs/cash | 8500¢ lay-up |
| Exact symbol | `FUEL_TANK_RESERVE_L` `machinery.ts:1298` | `machineHoursUntilService` | `repairDowntimeDays` `machinery.ts:994` | `coldStartFailureRisk` |
| Evidence class | source-verified | source-verified | source-verified | source-verified |

## Stage 7 — Operation, capacity, buffers and refuel

- The cutter is tractor-mounted with `fuel_capacity_l: null` and
  `fuel_l_per_hour: null` (`equipment.json:759`, `:773`): diesel is debited
  from the tractor's tank, not the cutter (Low FC-03). The 5 L reserve is
  enforced by `fuelBurnAgainstReserve` (`machinery.ts:1399-1419`).
- Cooler/bunch capacity gates flower storage through the flower cooler
  structure (`scenario.ts:170`; `FLOWER_COOLER_CAPITAL_CENTS`).
- A partial pass stops at the stored boundary; an empty tank pauses the order
  instead of completing it (`machinery-system.ts:420-429`).

## Stage 8 — Wear, service and breakdown

`applyMachineWear` persists condition and hours; `machineHoursUntilService`
counts down; `runScheduledMaintenance` debits the service cost; and
`breakdownHazard` is evaluated on a live Night tick with a disclosed alert.

## Stage 9 — Repair and parts

`repairQuoteCents` and `repairDowntimeDays` (`machinery.ts:994`) price parts
and downtime; `repairToolEntries` (`machinery-repair.ts:43`) exposes full,
express and yard paths. A rejected quote returns the input state, and restored
condition matches the quote.

## Stage 10 — Winter lay-up and cold start

`lay_up_machine` (`machinery-logistics.ts:1394`) charges
`MACHINE_LAY_UP_COST_CENTS = 8500` (`machinery-system.ts:2318`) and stores the
machine; `coldStartFailureRisk` applies the published penalty, and
`COLD_START_UPSET_PCT`/`COLD_WEAR_MULTIPLIER` are exported authorities
(`machinery.ts`). Un-lay-up and retry are non-destructive transitions.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 7 Operation | Fully functional | reserve, capacity, partial pass and pause are live; FC-03 is a Low doc claim |
| 8 Wear/service | Fully functional | wear, service clock and hazard are live |
| 9 Repair | Fully functional | priced quote, downtime, paths, no side effect on refusal |
| 10 Lay-up/cold | Fully functional | fee, storage, cold risk and retry are live |
