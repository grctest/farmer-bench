# Stage 4 — Reserve floor

**Verdict: WORKS-WITH-GAP.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/machinery-labor.md#Fuel and logistics`: `FUEL_TANK_RESERVE_L` = 5 L is an
unreachable safety floor; `lat.md/scheduler.md#Capacity` says a tank at reserve
maps to the `fuel-buffer` governing constraint in `capacityTruthView`.

## What works — the constant is consumed, not dead

`engine/machinery.ts#FUEL_TANK_RESERVE_L` (:1400) has these live callers:

| Consumer | File / symbol | Effect |
|---|---|---|
| Dispatch gate | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (:290–305) | `FUEL_EMPTY` + `enablingTool:'refuel'` when `fuelTankL <= 5` |
| Burn clamp | `engine/machinery.ts#fuelBurnAgainstReserve` (:1504–1510) | `usable = max(0, before − 5)`; tank never falls below 5 |
| Readout/alert | `engine/machinery.ts#lowFuelReserveObservation` (:1470–1486) | `usableL`, `lowReserve`, `FUEL_RESERVE_LOW` |
| Machine status | `tools/registry/machinery.ts` (:736–743) | `fuelReserveL`, `usableFuelL`, `lowFuelReserve` |
| Refuel result | `tools/registry/machinery-logistics.ts` (:979–983, :1151–1158) | reserve echoed to the agent |
| TMR path | `tools/registry/inputs.ts` (:988, :1038) | `FUEL_RESERVE_LOW` refusal + notice |
| Low-fuel notice | `engine/machinery-system.ts` (:2330–2339) | once-per-machine `FUEL_RESERVE_LOW` |
| Governing constraint | `engine/scheduler/capacity.ts#capabilityConstraint` (:883–900) | `FUEL_EMPTY` → `kind:'fuel-buffer'` with tank litres and "refuel before dispatch" |
| Preflight activation | `tools/registry-work-order-activation.ts` (:965–995) | `FUEL_RESERVE_INSUFFICIENT` if session burn > usable |

## What is broken or missing for the agent

- **L2 — one absolute floor for every tank size.** The floor is a flat 5 L
  regardless of tank: `defaultFuelCapacityL` (`machinery.ts#defaultFuelCapacityL`,
  :1534–1549) gives 500 L (combine), 300 L (truck), 200 L (tractor/sprayer),
  70 L (loader), 100 L (default). Five litres is <1% of a combine tank but ~7% of
  a loader tank, so the safety margin and the "dry" timing are inconsistent
  across the fleet. The gate and burn both use the same constant, so this is a
  calibration choice rather than a broken loop.
- The yard tank has capacity (`YARD_TANK_CAPACITY_L = 2000`,
  `machinery.ts:1394`) and stock but no published reserve floor; generator
  reserves are a separate seam (`generatorReserveHoursForState`). Low severity,
  noted for vocabulary consistency only.

## Fix (summary; full fix in findings-and-fixes.md)

Make the reserve `max(5, capacity × reservePct)` with one published percentage,
and thread tank capacity into `fuelBurnAgainstReserve` / `machineCapabilityVerdict`
/ `lowFuelReserveObservation`; or document the deliberate flat floor in
`lat.md/machinery-labor.md#Fuel and logistics` and keep the gate as-is.
