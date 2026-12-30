# 03 — Burn

**Stage goal:** `machineFuelBurnL` drives a real per-operation tank draw, not a
display number.

## What works

Burn is computed once per working tick from hours actually worked, not from a
flat hourly charge, and the same helper is shared by the tick, the pre-flight
gate and the TMR mixer.

- Caller chain: the scheduler advances an order and records `lastProgressHours`
  (`scheduler/index.ts`); the machinery tick finds the order by
  `lastProgressTick === clock.ticks`, resolves the bound power unit, and calls
  `machineFuelBurnL(hours, fuelRateLPerHour(machine, equipment), fuelUplift)`
  (`machinery-system.ts:411-419`).
- `fuelRateLPerHour` reads the catalog row's `fuel_l_per_hour` and falls back to
  the published table (`machinery-system.ts:819`).
- `fuelUplift` is the `Math.min(1, regimeFuelUplift(...) + terrainFuelUplift(...))`
  (`regimeFuelUplift` at `machinery-system.ts:1046`: calibration + weight + fuel
  quality + deep-till uplift), applied as
  `hours × rate × (1 + uplift)` (`machinery.ts:1627`).

Measured draw (`probe-03`, seed 1):

| Field | Value |
|---|---|
| Machine | `row_crop_tractor_150` |
| Catalog rate | 14 L/h |
| Order | till 40 acres, `field_cultivator_15ft` |
| `lastProgressHours` | 4.997 h |
| Tank before → after | 250 → 172.34 L |
| Litres drawn | 77.66 L |
| Implied uplift over `hours × rate` | 0.11 (11%) |

The 11% uplift is consistent with the persisted calibration/weight/deep-till
stacks (the engine starts tyres/tillage calibration as overdue). The draw is
routed through `fuelBurnAgainstReserve` (`machinery-system.ts:424`), so a tick
can never push the tank below the 5 L floor.

The tank is real state, not a display value: `get_machinery_status` and
`v6.fuel` read the same `machine.fuelTankL` afterwards (`probe-03`, `probe-06`).

## What is broken or missing

- **F4 — the tillage fuel multiplier does not reach the physical tank draw.**
  `scheduler/index.ts:2565-2589` multiplies `workOrderFuelBurnL(...)` by
  `tillagePolicyFor(field).fuelMultiplier` (no-till `0.05`, strip-till `0.5`,
  reduced `0.7`; `tillage-policy.ts:18-61`). But `regimeFuelUplift`
  (`machinery-system.ts:1046`) never reads the tillage policy, and the tick's
  `machineFuelBurnL` call at `machinery-system.ts:411` receives only the
  calibration/weight/quality/deep-till uplift. On an on-board-tank machine the
  scheduler's `burnLitres` is not posted at all (`postWorkOrderCosts` skips fuel
  for `onBoardTank`, see 06-cost-posting), so the tillage multiplier changes no
  litres drawn and no cost paid. The "no-till saves fuel" promise only reaches
  tankless machines.
- Terrain uplift is read and folded in the tick, but `workOrderFuelBurnL`
  (pre-flight projection) uses `terrainFuelUplift` too — both call sites agree on
  that part.
- No per-tick lit review: `applyFuelReserveNotices` (`machinery-system.ts:2468`)
  fires once per day per machine, so an order that refuels and re-drains the
  same day does not re-alert (by design, day-stamped).

## Fixes

- Fold `tillagePolicyFor(field).fuelMultiplier` into the tick's burn — e.g.
  pass the field's multiplier into `regimeFuelUplift` (or multiply `burnL`
  before `fuelBurnAgainstReserve`) at `machinery-system.ts:390-424`, and have
  `workOrderFuelBurnL` share that same computation so pre-flight and tick
  cannot drift. See F4.
- Publish the effective uplift used for a tick (calibration/weight/quality/
  tillage) in the machine status if burn transparency matters to the agent
  (F5).

## Evidence

- `probes/probe-03-burn-reserve-gating.seed1.out` (`burnMeasurement`).
- `probes/probe-04-cost-posting.seed1.out` (`tankBefore`/`tankAfter`, 77.66 L
  drawn for the same order).
- Source: `src/farmbench/engine/machinery.ts#machineFuelBurnL`,
  `src/farmbench/engine/machinery-system.ts:390-424`,
  `src/farmbench/engine/scheduler/index.ts:2560-2589`.
