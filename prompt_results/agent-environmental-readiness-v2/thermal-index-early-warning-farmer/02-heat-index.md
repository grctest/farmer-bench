# Stage 2 - Heat index

## What works (source-verified)

- `heatStressIndex(tempC, rhPct)` is the NWS THI formula
  (`T_F - 0.55*(1-RH/100)*(T_F-58.34)`) with humidity clamped and the result
  rounded (`src/farmbench/engine/livestock-depth.ts:268-273`).
- The heat penalty is live from 32 C: `thermalBandsForDay` adds a health load at
  `tMaxC >= 32` and mortality at `>= 35`, with a bounded humidity uplift
  (`src/farmbench/engine/livestock-ration.ts:1131-1160`), and the tick folds
  that into mortality/health/yield through `heatFactorForHerd`
  (`src/farmbench/engine/livestock-tick.ts:254-281`).
- THI is live in fertility: `heatFertilityFactor`
  (`livestock-ration.ts:886-909`) feeds conception probability and
  `thiConceptionPenalty` feeds gestation loss
  (`src/farmbench/engine/livestock-breeding.ts:346-350`).

## Gaps for an agent (H1)

- **Three heat authorities.** `stressIsDangerous(thi,'heat')` uses
  `HEAT_DANGER_THI = 80` and has no runtime caller; `heatStressDanger` is used
  by the readouts only and is algebraically identical to `tMaxC >= 32`; the
  tick uses `HEAT_BANDS` (also 32 C). `HEAT_BANDS.heatDangerThi` is a third dead
  80.
- **Humidity does not move the danger flag.** Since
  `THI(t,rh) - THI(32,rh) = 1.8(t-32)[1-0.55(1-rh/100)]`, the humidity terms
  cancel exactly. At 30 C/90% RH the THI is ~84 (danger under the classic band)
  while `heatDanger` is false and the tick penalty is zero - yet conception is
  already penalized.
- **Two THI implementations.** `heatStressIndex` in `livestock-depth.ts` and
  the private `temperatureHumidityIndex` in `livestock-ration.ts:911-917` are
  identical copies that can drift (L4).
- **Heat dome not applied.** The event uplift in `weatherForStateRead` is only
  passed by the agronomy path, so livestock thermal reads ignore an active heat
  dome (M6).
- **Wind and solar ignored** by THI (L1).

## Fix

Use one heat rule everywhere: either THI-80 (or a species THI table) as the
single predicate, or recalibrate `HEAT_DANGER_THI` against the 32 C band and
delete the others. Publish the threshold and margin, and import one THI
helper. See H1 in `findings-and-fixes.md`.
