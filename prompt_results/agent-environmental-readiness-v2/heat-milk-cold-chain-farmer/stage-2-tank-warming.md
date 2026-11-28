# Stage 2 — Tank warming (heat–milk cold chain)

## Intent

`lat.md/weather.md` and `lat.md/livestock.md` intend that a hot day warms the bulk tank through the nightly dairy tick, so a cold chain can break without a scripted cooler-failure event.

## Verified implementation

- `dairyTankTick` (`engine/dairy-operations.ts:343-361`) calls `nextTankTempC` with `priorTankTempC`, `coolerFailure`, `ambientC` and `coolerCapacityCPerTick`, then derives `dumpShare: tankDumpShare(tankTempC)`. `source-verified`.
- `tankDumpShare` (`:317-330`) is graded: 0 at/below `TANK_TEMP_SAFE_MAX_C`, 1 at/above `TANK_TEMP_FULL_DUMP_C`, linear in between to three decimals. `source-verified`.
- The nightly pass builds the tick with live weather: `engine/livestock-tick.ts:1179-1189` constructs `dairyTankTick({ ..., coolerFailure, ambientC: ..., coolerCapacityCPerTick: ... })`, and `engine/livestock.ts:370,499` derives `coolerFailure` from `isEventActive(state.events, 'cooler_failure', ticks)`. `source-verified`.
- Ambient source: today's `runWx` comes from `engine/weather.ts#weatherForRunDay`, so a hot day's `tMaxC` reaches the dairy path. `source-verified`.

## Verdict

**Works.** The heat→tank wiring is live and the dump gate is genuinely graded, not a constant.

## Notes

The graded share is computed twice in the nightly tick: `tankDumpShareValue` drives real milk removal (`livestock-tick-helpers.ts:516,533`) and the priced dump ledger (`livestock-tick.ts:549-568`). Both consume the same shared helper, so there is no second authority for the physical loss.
