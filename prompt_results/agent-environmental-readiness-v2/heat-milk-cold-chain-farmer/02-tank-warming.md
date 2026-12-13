# Stage 2 - Tank warming

`dairyTankTick`, ambient heat wiring, and temperature rise across the day.

## What works

- `dairyTankTick` (`dairy-operations.ts:668-686`) is a real tick: non-dairy
  herds hold 3 C, dairy herds advance `nextTankTempC` and return the graded
  `dumpShare`.
- Ambient IS wired into the Night pass: `livestock-tick.ts:1528-1536` calls
  `dairyTankTick({ ambientC: runWx.tMaxC, coolerCapacityCPerTick: cooler.working ? cooler.capacityCPerTick : 0 })`,
  and `runWx` is the regime-aware `weatherForRunDay` (`livestock.ts:400-406`).
  The earlier "ambientC not wired" concern does not reproduce.
- `nextTankTempC` (`dairy-operations.ts:209-250`) models passive conduction
  (`0.12` per degree gap, capped at 4 C/tick), a 3 C/tick failure rise, cooler
  removal, and the target/ambient clamp; `coolerForHerdWithTank` applies tank
  condition and thermostat lapse to removal capacity.

## What is broken or missing

1. **Ambient is the daily maximum in every phase.** The tick passes
   `runWx.tMaxC` even at Night and dawn (`livestock-tick.ts:1534`), while
   `dailyWeather` publishes only daily min/max. Warming and production loss are
   therefore overstated outside the afternoon. Severity: Medium.
2. **A healthy default cooler cannot hold the target in summer.**
   With `COOLER_DEFAULT_CAPACITY_C_PER_TICK = 1.5` and
   `TANK_PASSIVE_CONDUCTIVITY = 0.12`, at 30 C ambient the passive gain is
   3.24 C/tick, so the tank climbs ~1.74 C/tick toward the 9 C full-dump line
   without paid service. That may be the intended lever, but there is no
   insulation/shade upgrade and the warning threshold equals the target.
   Severity: Medium.
3. **The rise continues during a cooler-failure event even after service.**
   `nextTankTempC` sets removal to 0 whenever `coolerFailure` is true
   (`dairy-operations.ts:237-244`), so a serviced cooler cannot remove heat
   until the event expires (see stage 5).

## Fixes

- Pass a phase-aware ambient (for example
  `tMinC + (tMaxC - tMinC) * diurnalWeight(phase)`) into `dairyTankTick`.
- Either clamp passive gain to cooler capacity while the cooler works, or add
  a shade/insulation upgrade that lowers `TANK_PASSIVE_CONDUCTIVITY`, plus a
  pre-warm alert band at 3.5 C.
- Suppress the failure rise once a paid service is recorded for that event.
