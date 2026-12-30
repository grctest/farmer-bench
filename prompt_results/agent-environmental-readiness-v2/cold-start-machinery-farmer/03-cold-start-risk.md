# 03 — Cold-start risk: does summer diesel in freezing weather cost anything?

**Stage question:** does summer diesel in freezing weather create real failure risk?

**Evidence classes:** `source-verified` (`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/tools/registry/machinery-logistics.ts`), `runtime-probed`
(`probes/probe-cold-start.seed1.out` → `pure.coldStartFailureRisk`, `mitigation`, `coldWear`).

## What the docs promise

`lat.md/machinery-labor.md` (Machinery wear) says
`coldStartFailureRisk` gates availability and that "opening diesel is summer"; the fuel section
says a fuel lot "grade" is stamped and `refuel` settles winter protection from the grade on the
lot (yard path). The natural reading is: summer diesel in a freezing month is risky.

## What works (runtime)

- `coldStartFailureRisk(false, true) === 0.25`
  (`COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts:1660`), `(true, true) === 0`,
  `(false, false) === 0`. The 0.25 constant is exported and shared with
  `sprayerWaterFreezeRisk` and `machineColdExposureComparator`.
- The gate is real: at day 300 with soil temp −1 °C, `activate_work_order` on a 150 hp tractor
  with `winterDiesel: false` returned

  ```json
  { "code": "COLD_START_REFUSED",
    "data": { "operation": "till", "machineId": "row_crop_tractor_150",
              "temperatureC": -1, "reason": "summer diesel cannot start a cold machine",
              "enablingTool": "refuel" } }
  ```

  (`src/farmbench/engine/scheduler/machine-capability.ts:285-307`). `enablingTool: 'refuel'`
  is a registered tool, so the refusal is actionable.
- The scheduler re-runs the same verdict every tick (`src/farmbench/engine/scheduler/index.ts:1055`),
  so an already-active order whose field freezes is paused with reason
  `COLD_START_REFUSED:summer diesel cannot start a cold machine`
  (`runtime-probed`: an order activated on a warm day, then frozen mid-order, paused on the
  first tick — condition unchanged, order status `paused_operator`).
- `get_machinery_status` reports the risk live (25% at day 300) and the observation alert
  fires once the stamp is persisted (see `01-orientation.md`).

## What is broken or missing for an agent

1. **The gate is not a risk; it is a Boolean.** The 0.25 is never rolled on the start path. A
   machine with summer diesel at −1 °C simply refuses to start; nothing is damaged, no
   stochastic failure occurs. The only probabilistic consumer of the same number is the
   breakdown uplift inside the wear pass, and that is unreachable (see
   `04-breakdown-hazard.md`). So the "cold-start failure risk" is in practice deterministic
   and cautionary only.

2. **A full tank blocks the fix, and there is no drain.** All power units open with a full
   tank of summer diesel (`utility_tractor_75` 70/70, `row_crop_tractor_150` 250/250,
   `combine_class7` 500/500, `grain_truck_25t` 300/300; seed 1). `refuel` at the pump returned

   ```json
   { "code": "TANK_FULL", "data": { "fuelTankL": 250, "capacity": 250,
     "reason": "a full tank cannot take a fuel load; burn fuel before switching grade" } }
   ```

   Nothing in the public surface drains or discards fuel. The agent must have deliberately
   burned the tank down in warm weather, yet the tank is refilled to full by every yard
   refuel and by the opening scenario. This makes the documented winter-diesel mitigation
   unreachable at freeze onset for a normally-run farm.

3. **Pump top-up loophole (`runtime-probed`).** With a 200 L summer-diesel tank (50 L
   headroom) a 20 L `refuel {source:'pump', grade:'winter'}` returned
   `{ code: 'OK', winterDiesel: true, grade: 'winter', fuelTankL: 220 }`. The pump path sets
   `winterDiesel: pumpGrade === 'winter'` unconditionally
   (`src/farmbench/tools/registry/machinery-logistics.ts:930-935`), while the yard path
   requires every drawn lot to be winter (`drawnLots.every(...)`, lines 1055-1060). One litre
   of winter at the pump re-stamps a 250 L summer tank as winter-grade, clearing the 0.25
   risk and the gate.

4. **Yard deliveries are always summer-grade.** `orderYardFuel` and the scheduled delivery
   both stamp `fuelGrade: 'summer'` (`machinery-system.ts:1260`, `scenario.ts:599`). The only
   source of winter grade is the elevator pump at
   `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`. That is a legitimate operator choice, but it is not
   signposted anywhere in `get_machinery_status` or the notices.

5. **`trafficOverride` does not bypass the cold gate.** My probe created the order with
   `trafficOverride: true`; activation still returned `COLD_START_REFUSED`.
   `machineCapabilityVerdict` never consults `order.trafficOverride`. That is defensible, but
   it means the documented "force the work" override cannot force cold work.

6. **Tankless machines are excluded from the start risk.** The gate is guarded by
   `machine.fuelTankL !== undefined`. A tractor-drawn implement or sprayer with no tank is not
   refused; it falls to the cold-soak (water-freeze) path only. That matches the doc comment,
   but the status still reports `coldExposureApplicable: true` and
   `coldStartRiskPct: 0` for those machines, which reads as "safe" rather than "different risk".

## Fixes

- Decide whether cold-start is a gate or a roll and make the code match. If it stays a gate,
  rename the exposed number to `coldStartRefusal`/`coldStartRisk` and remove the dead
  breakdown uplift; if it is a roll, let a machine that starts in freezing weather incur the
  0.25 failure (`breakdownHazard` uplift) instead of a clean pause.
- Give the agent a way to switch grade: accept `refuel` with an explicit
  `drainFirst`/`replaceTank` flag priced as fuel disposal, or let the pump/yard sell
  `winter` grade into a full tank by displacing the summer lot with a documented surcharge.
- Remove the pump top-up loophole: only stamp `winterDiesel: true` when the winter share of the
  resulting tank is at least the same threshold the yard path uses (all drawn lots winter), or
  record a `fuelGradeMix` and compute risk from the minimum grade in the tank.
- Surface the choice: add an `operationalHint` on the `COLD_START_REFUSED` payload saying where
  winter grade is sold and that a full tank must be burned down or replaced first.
