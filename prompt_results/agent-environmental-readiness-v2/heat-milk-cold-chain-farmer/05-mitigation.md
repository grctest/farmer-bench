# 05 — Mitigation: cooling actions that mutate tank state

**Stage goal:** the agent can pay to prevent or recover from tank warming, and the spend has a real, visible effect.

## The action surface

`manage_dairy` (`src/farmbench/tools/registry/animal-care.ts`, phase `M/A/E`) is the cold-chain tool:

| Action | Cost | Mutation | Notes |
|---|---|---|---|
| `bind_tank` | 0 | sets `herd.tankMachineId` | binds a delivered, serviceable `bulk_tank`; 2,000 L capacity gate |
| `bind_tank` / machine lifecycle | 0 | `bulkTankServiceable` | a grounded/laid-up/out-of-service tank reports `COOLER_UNAVAILABLE`, enabling `repair_machine` |
| `cool_tank` | `COOL_TANK_COST_CENTS` = 900 ¢ | sets `herd.tankTempC = 3` | instant reset; `tankDumpShare` recomputes to 0 |
| `service_cooler` | `COOLER_SERVICE_COST_CENTS` = 4,500 ¢ | sets `herd.cooler = { capacityCPerTick: servicedCoolerCapacityCPerTick(ambientC), working: true, lastServiceYearIndex, lastServiceDay }` | capacity sized to the ambient at the call; capped at `COOLER_MAX_CAPACITY_C_PER_TICK` = 5 |
| `get_dairy_status` | 0 | read-only | reports `holdsTarget` |
| `calibrate_equipment kind=thermostat` | labour hours | stamps `machine.calibrationDays.thermostat` | restores the 0.6× timeout penalty on `bulkTankCoolerCapacityCPerTick` |

Supporting actions: `buy_machine` (tank/parlor) and `repair_machine`, `calibrate_equipment kind=milking_parlor` (component quality), `mix_tmr` (yield).

## What works (state mutation is real, not a notice)

Probe (`seed 1`, day 210, `tMaxC 27.4`):

- `service_cooler` returned `{ ambientC: 27.4, installedCapacityCPerTick: 2.93 }`, charged 4,500 ¢ to `repairs`/`cash`, and the tank then held at 3.0 °C through four night ticks.
- `cool_tank` charged 900 ¢ and reset a warm tank to 3.0 °C (`tankDumpShare` → 0), and a collection succeeded the same day.
- `calibrate_equipment kind=thermostat` raised effective capacity from 1.76 to 2.93 °C/tick on a serviced tank (`holdsTarget` true).
- The `dairy:tank:<id>` alert names `manage_dairy action:cool_tank`; the observation and herd records publish `requiredCapacityCPerTick` (via `get_dairy_status`) so the agent can decide to service before the dump.

The interaction is meaningful: `service_cooler` is not a one-off purchase — the *installed* capacity is sized to the call-day ambient, so a hotter day later in the season will exceed it and `holdsTarget` flips false. The agent must re-service on hotter days or calibrate the thermostat. In a full-year probe, holding the tank at target with `service_cooler` required 14–101 service calls depending on the policy, at 4,500 ¢ each. This is a genuinely expensive lever, not cosmetic.

## What is broken or misleading

1. **A cooler-failure event cannot be ended** (High, F2). `service_cooler` writes `herd.cooler` but `coolerFailure` stays true while the event is active; the paid capacity is ignored until the 2-tick event expires. `cool_tank` resets the temperature but the next failure tick re-adds 3 °C. With 2 ticks × 3 °C = 9 °C, an event on a warm day is a full dump unless the agent times `cool_tank` between ticks.
2. **The cooler capacity the agent sees is not the capacity that applies** (High, F3). Before any `service_cooler`/`bind_tank`-with-custom-capacity, `get_observation` and `get_herd_status` report `coolerCapacityCPerTick: 0`, so the agent's own model says "no cooling" while the tick is actually cooling at 1.5 °C/tick (and a serviced tank reads 0 in the observation until `herd.cooler` is populated). Only `get_dairy_status` resolves the bound tank.
3. **`service_cooler` sizing ignores tomorrow.** There is no forecast-aware service; the agent has to call `service_cooler` every time ambient exceeds the installed capacity. The cost model is therefore very sensitive to the agent's call cadence (the annual probe spent $45 × 14–101 calls).
4. **Thermostat lapse is invisible in the main readouts.** `get_dairy_status.holdsTarget` shows the symptom, but `get_machinery_status` is where the calibration clock lives. A correct agent needs to cross-reference two tools to know that a 0.6× penalty is why the cooler no longer holds.

## Verdict for this stage

**Mitigation is real, persisted and priced**, but the primary *preventive* action (`service_cooler`) is neutralised by an active failure event and the primary *readout* of capacity is wrong in two of three surfaces.

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

