# Stage 2 - Tank warming

## What works (source-verified)

- `src/farmbench/engine/dairy-operations.ts#nextTankTempC(priorTemp, {coolerFailure, ambientC, coolerCapacityCPerTick})`
  models passive heat leak toward ambient and active cooler removal toward the
  4 C target: ambient conduction drives the healthy path, a faulted cooler adds
  `TANK_TEMP_RISE_PER_TICK_C` and disables removal, and a serviced cooler
  recovers at its capacity.
- Ambient heat is wired from the live weather: `livestock-tick.ts` line 1550
  passes `ambientC: runWx.tMaxC` (regime-aware) into `dairyTankTick`.
- `dairyTankTick` validates dairy-ness and returns `{tankTempC, dumpShare}`;
  `tankDumpShare` grades the dump from the temperature (`TANK_TEMP_SAFE_MAX_C` 4,
  `TANK_TEMP_FULL_DUMP_C` 9).
- `headWeightedTankTempC` weights multiple herds' tanks by head for the sale path.

## Gaps for an agent

- The ambient input is the day's tMax, applied at every phase tick even at Night when the tank is cooling - a single daily extreme is reused as the ambient temperature for the whole day (Low).
- The cooler capacity is per herd and consumed every tick, so the passive gain can exceed removal on hot days even with a working cooler; that is intended, but no readout shows the margin (Low).

## Verdict

**Functional**: ambient heat really warms the tank across the day.
