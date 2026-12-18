# Stage 1 — Orientation

**Verdict: WORKS-WITH-GAP.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/machinery-labor.md#Fuel and logistics` publishes burn
(`machineFuelBurnL`), tank sizes (`defaultFuelCapacityL`, `YARD_TANK_CAPACITY_L`),
the safety floor (`FUEL_TANK_RESERVE_L`), bulk tiers and delivery pricing.
`lat.md/scheduler.md#Capacity` says the UI reads the `fuel-buffer` governing
constraint from `capacityTruthView` and never recomputes it. `lat.md/simulation.md#Phase clock`
gives four phases/day, hours 06:00–21:00 interactive.

## What works

The persona's three orientation reads all surface fuel state:

- `get_machinery_status` — handler `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
  (tool declared at :638); each row sets `fuelTankL`, `fuelCapacityL`,
  `winterDiesel`, `inFuelRegime`, `fuelReserveL` (`FUEL_TANK_RESERVE_L`), `usableL`
  and `lowFuelReserve` via `lowFuelReserveObservation` (:727–747). Live caller
  chain: tool handler → `lowFuelReserveObservation`
  (`engine/machinery.ts#lowFuelReserveObservation`, :1470–1486) → `FUEL_TANK_RESERVE_L`
  (:1400).
- `get_inventory` — `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  (:421–445) returns the raw inventory lots, including the opening diesel lot
  `L-001` (`quantity 1000`, `valueCents 120000`, `fuelGrade: 'summer'`,
  `fuelContaminationPct: 0`, `fuelQualityStamp: 'clean'` —
  `engine/scenario.ts#OPENING_DIESEL_LOT`, :70–80) and delivered lots stamped
  `fuelGrade: 'summer'` (`engine/machinery-system.ts#deliverDueFuel`, :1176–1190).
- `buildObservation` — `src/farmbench/engine/observe.ts` fuel block (:266–302):
  `yardDieselL` (sum of diesel lots), `yardCapacityL` (`YARD_TANK_CAPACITY_L`),
  per-machine `{fuelL, reserveL, usableFuelL, lowReserve, alertCode}`,
  `lowReserveCount`, `quoteCentsPerL` (`dieselQuoteCentsPerL`),
  `deliveryFeeCentsPerL`, `elevatorPumpPremiumCentsPerL`, `bulkTiers` and
  `enablingTool: 'refuel'`.
- A low tank also emits `FUEL_RESERVE_LOW` once per machine
  (`engine/machinery-system.ts`, :2320–2340, caller of `lowFuelReserveObservation`).

## What is broken or missing for the agent

- **L1 — no burn forecast.** None of the three reads publishes an estimate of
  how many phases/hours of work the usable litres will cover. Observed fields are
  tank/capacity/stock/reserve only (`observe.ts:279–302`;
  `registry/machinery.ts:727–747`); no `phasesOfFuelRemaining`-style key exists
  anywhere in `src/farmbench` (grep: no burn-forecast/runway symbol for fuel).
  The agent can see it is low but cannot schedule a refuel before the gate fires.
- The yard tank publishes capacity and stock but no reserve floor of its own;
  `FUEL_TANK_RESERVE_L` is a machine-tank floor only
  (`machinery.ts:1394` vs `:1400`). Low severity, disclosed here rather than a
  separate finding.

## Fix (summary; full fix in findings-and-fixes.md)

Add a bounded `burnForecast` to the observation machinery and fuel views derived
from the existing `workOrderFuelBurnL` helper
(`engine/machinery-system.ts#workOrderFuelBurnL`, :873–923) and `usableL`, with an
explicit `basis` label; never accept a caller-supplied burn number.
