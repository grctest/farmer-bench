# Stage 2 — Tank warming

Does ambient heat actually raise bulk-tank temperature across the day? **No.** `dairyTankTick` is genuinely wired to the nightly livestock pass and to the day's `tMaxC`, but `nextTankTempC` consults `ambientC` *only* while a `cooler_failure` event is active. A hot day with a healthy cooler leaves the tank at its 3 °C target.

## What works

- The tick is real and reached. `dairyTankTick` (`src/farmbench/engine/dairy-operations.ts:143-157`) reads `priorTankTempC`, `coolerFailure` and optional `ambientC`, returns `{ tankTempC, dumpShare }`, and is called for every herd every tick at `src/farmbench/engine/livestock-tick.ts:764-773`. Non-dairy herds hold the passing 3 °C tank (`dairy-operations.ts:149-151`).
- Ambient heat reaches the call site: `src/farmbench/engine/livestock.ts:333-339` computes `runWx = weatherForRunDay({...})`, and `livestock-tick.ts:770` passes `ambientC: runWx.tMaxC`. `weatherForRunDay` (`weather.ts:956-970`) layers the climate regime on `dailyWeather` (`weather.ts:103-148`); the `heat` regime adds +4 °C (`weather.ts:632`). Summer normals peak near 28–30 °C (`weather.ts:72-90`). [[lat.md/weather#Daily weather]] [[lat.md/livestock#Livestock and apiary#Dairy and processing]]
- The `cooler_failure` event exists in the shipped catalog with `annual_probability: 0.02` and `duration_ticks: 2` (`src/farmbench/catalog/data/events/events.json:113-119`), is staged by `createEventSystem` (`events.ts:84-140`), and is read by `isEventActive` in `livestock.ts:326-330`.

## What is broken or missing for an AI agent

- **F-01 — ambient heat is inert without a fault.** `nextTankTempC` (`dairy-operations.ts:97-115`) branches: when `coolerFailure === true` it warms toward ambient by `TANK_TEMP_RISE_PER_TICK_C = 3` (`:109`); otherwise it *ignores `ambientC` entirely* and recovers toward `TANK_TEMP_TARGET_C = 3` by 1.5 °C/tick (`:110-113`). There is no passive conduction term, no insulation, no ambient-driven warming. A 35 °C heat day with a working cooler cannot warm the tank or force a dump, so the persona's entire edge is disconnected from the weather it watches.
- **F-06 — the trigger is rarer than the lens.** With `p = 0.02` over 1460 ticks the expected count is ~0.02 cooler failures per 365-day season; most fixed seeds see none. The catalog's `heat_wave` event (`events.json:158-165`, `p = 0.15`, 10 ticks) has **no production consumer** — only a union member (`weather.ts:978`) and a magnitude band (`events-breadth.ts:19`). So heat waves neither warm the tank nor stage cooler faults.
- **F-07 — the warming constants are uncalibrated.** `TANK_TEMP_SAFE_MAX_C = 4`, `TANK_TEMP_FULL_DUMP_C = 9`, `TANK_TEMP_RISE_PER_TICK_C = 3`, `TANK_TEMP_RECOVERY_PER_TICK_C = 1.5`, `TANK_TEMP_AMBIENT_C = 20` (`dairy-operations.ts:84-94`) are flat constants with no relation to heat magnitude, tank volume, milk mass or cooling capacity. A 2-tick fault drives 3 → 6 → 9 °C and lands at a full dump on essentially every hot day; on a cool day it still ends near 9 °C as long as `tMaxC ≥ 9`. Ambient severity does not differentiate the outcome.
- The graded 4→9 °C dump band (`tankDumpShare`, `dairy-operations.ts:117-130`) is therefore exercised for at most one tick before saturation. Reported cooling capacity does not exist as a state variable; the only "capacity" is the binary `coolerFailure` flag.

## How to fix

1. Give `nextTankTempC` an ambient-driven term that applies even when the cooler works, e.g. `passiveGain = clamp((ambientC - target) * conductivity)` with cooling removal `coolerCapacityCPerTick`; let `coolerFailure` zero the removal. Pass capacity from a persisted per-herd cooler state.
2. Wire `heat_wave` into the livestock/tank path (`weather.ts`/`events.json` consumer) or raise `cooler_failure` probability enough that a fixed seed reliably produces one; publish a seeded assertion that a hot day moves `tankTempC` even without a fault.
3. Calibrate the temperature thresholds and rise/recovery rates against milk mass, ambient heat and cooler capacity; add a test showing graded (partial) dumps across a realistic heat gradient rather than instant 9 °C saturation.

## Evidence

Source-verified: `dairy-operations.ts:84-94,97-115,117-130,143-157`; `livestock-tick.ts:764-773,770`; `livestock.ts:326-330,333-339`; `weather.ts:72-90,103-148,632,956-970`; `events.json:113-119,158-165`; `events.ts:84-140`; `events-breadth.ts:19`. Seed-1 runtime probe blocked by environment EIO (see folder README).
