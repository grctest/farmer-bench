# 02 — Tank warming: `dairyTankTick`, ambient heat wiring and rise across the day

**Stage goal:** ambient heat actually moves the bulk-tank temperature, every tick, in a way the agent can price.

## The live path

1. `src/farmbench/engine/livestock.ts#createLivestockSystem` resolves one `runWx` per tick with `weatherForRunDay({ seed, climate, yearIndex, day })` and the cooler-failure flag:
   `coolerFailure = isEventActive(state.events, 'cooler_failure', ticks) || !powerAvailable(state)`.
2. `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (~1545) calls
   `dairyTankTick({ isDairy, priorTankTempC: herd.tankTempC, coolerFailure, ambientC: runWx.tMaxC, coolerCapacityCPerTick: cooler.working ? cooler.capacityCPerTick : 0 })`.
   The same `tMaxC` is fed to all four ticks of the day (morning/afternoon/evening/night).
3. `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (the math):
   - `passive = clamp((ambientC - tankTempC) * 0.12, 0, 4)` — ambient conduction per tick;
   - `failure = coolerFailure ? 3 : 0` and `removal = coolerFailure ? 0 : max(0, capacity)`;
   - `next = clamp(tankTempC + passive + failure - removal, 3, ambientC)`, rounded to 0.1 °C.
4. The result is written back to `herd.tankTempC` in the same Night pass (`livestock-tick.ts` ~1821).

`open loop` note: `liveHazardTriggersEnabled` does not change this path.

## Measured behaviour (seed `1`, runtime-probed)

Ambient `tMaxC` across the year (seed `1`, year 0): day 1 `11.6`, day 60 `19.3`, day 120 `30.8`, day 180 `31.6`, day 210 `27.4`, day 240 `20.0`, day 300 `4.7`, day 350 `7.6` °C.

Starting at 3.0 °C on day 210 (`tMaxC 27.4`), over four ticks:

| Configuration | Tick temps (°C) | End `dumpShare` |
|---|---|---|
| Default cooler (1.5 °C/tick), no service | 3 → 5.0 → 6.8 → 8.4 → 9.8 | 1.0 (full dump) |
| `service_cooler` (installed 2.93) but thermostat lapsed | 3 → 4.2 → 5.2 → 6.1 → 6.9 | 0.58 |
| `service_cooler` + `calibrate_equipment kind=thermostat` | 3 → 3.0 → 3.0 → 3.0 → 3.0 | 0 |

With an active `cooler_failure` event (2 ticks) starting at 3 °C: 3 → 6 → 9 °C, i.e. a deterministic full dump.

## What works

- The ambient signal is the real seasonal weather (`tMaxC`), so winter days (tMax 4.7 °C at day 300) never warm the tank above target while 30 °C summer days do. The loop is not cosmetic.
- The thermostat calibration debits real capacity: `bulkTankCoolerCapacityCPerTick` multiplies the installed capacity by the machine work-rate factor and a `0.6` factor when the thermostat is overdue; a 2.93 °C/tick service drops to 1.76 and loses the tank. The calibration mechanic is live and consequential.
- Failures are deterministic and visible: the agent can compute from `requiredCapacityCPerTick` and a forecast whether today's cooler holds.

## What is broken or missing

1. **Heat domes do not raise tank ambient.** `weatherForRunDay` is called without `events`/`tick` in `livestock.ts`; `activeHeatDomeUpliftC` only runs when both are supplied. A declared heat-dome event therefore does not warm the tank beyond the base day `tMaxC` (F6).
2. **A cooler failure is a guaranteed dump.** With the catalog's `duration_ticks: 2` and `TANK_TEMP_RISE_PER_TICK_C = 3`, any active `cooler_failure` event starting from 3 °C reaches 9 °C (full dump) on its second tick. There is no graded escape unless the agent calls `cool_tank` between the two ticks.
3. **Cold-chain failure also fires on a power outage** (`!powerAvailable(state)`), but the failure message and notice only name the cooler (`COOLER_FAILURE`). An agent that fixes the tank/cooler during a grid outage gets no benefit and is not told the cause is power. The enable path is `manage_*` power tools, not `manage_dairy`.
4. **Same `tMaxC` for every tick.** The four ticks use one peak temperature, so a "cool morning" never exists; the hour-of-day shape is flat. This is a modelling simplification, not a bug, but it makes the tank rise ~2 °C on the first tick even at dawn.

## Verdict for this stage

**Live and consequential**, with one wiring gap (heat-dome uplift) and an un-differentiated failure cause (power vs cooler). No action is needed for the core warming loop.

**Evidence:** `source-verified`; temperatures `runtime-probed` on seed `1`.

