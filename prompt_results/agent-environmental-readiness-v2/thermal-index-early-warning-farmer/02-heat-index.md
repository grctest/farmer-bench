# 2. Heat index

How `heatStressIndex` and the heat danger band are computed from `tMax` (and
humidity).

**Status: works, with one Medium calibration caveat.**

## The computation

- `heatStressIndex(tempC, rhPct)` (`src/farmbench/engine/livestock-depth.ts:268`)
  is the NWS temperature-humidity index in Fahrenheit-equivalent units:
  `tempF = 1.8*tempC + 32`, `thi = tempF - 0.55*(1 - rh/100)*(tempF - 58.34)`,
  humidity clamped to 0..100 and rounded.
- `heatStressThresholdForHumidity(rhPct)` (`livestock-depth.ts:275`) returns
  `heatStressIndex(HEAT_STRESS_TEMP_C, rhPct)` where `HEAT_STRESS_TEMP_C = 32`
  (`src/farmbench/engine/safety-system.ts:70`). So the danger threshold is the
  THI value the live `>= 32 °C` health band produces at the day's humidity.
- `heatStressDanger(tMaxC, rhPct)` (`livestock-depth.ts:281`) is
  `heatStressIndex(tMaxC, rh) >= heatStressThresholdForHumidity(rh)`. Because
  THI is monotonic in temperature at fixed humidity, this is exactly
  `tMaxC >= 32 °C`.
- `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255`) is the fixed THI threshold
  used by `stressIsDangerous(index, 'heat')`. It is the *other* heat rule.

## How the live tick uses heat

`thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:1122`) and
`HEAT_BANDS` (`livestock-ration.ts:831`) set `healthOnsetC: 32`,
`mortalityOnsetC: 35`, `intakeOnsetC: 32`, `intakeFloorC: 38`, and
`humidityOnsetPct: 55` (with 70 / 80 tiers adding health load at
`tMaxC >= 32`). `heatIntakeFactor` ramps intake linearly 32 → 38 °C to a 0.7
floor (`livestock-ration.ts:953`); `heatFactorForHerd` adds airflow, density,
water and shelter levers (`livestock-ration.ts:1023`); `mitigateThermalLoad`
scales the penalty by the shelter factor (`livestock-ration.ts:1077`). The tick
computes `thermalFactor` only when `tMaxC >= 32`
(`src/farmbench/engine/livestock-tick.ts:259`) and charges
`heatLossCents = (1 - thermalFactor) * valuePerHead * head * 0.02` at Night
(`livestock-tick.ts:895`).

Breeding also consumes the same THI curve: `thiConceptionPenalty`
(`src/farmbench/engine/livestock-breeding.ts:354`) feeds
`gestationLossProbability` (`livestock-breeding.ts:365`), which the tick calls
with the day's `tMaxC` and `rhPct` (`livestock-tick.ts:787`).

## What works

- The heat index is live in the tick and in delivery: `herdClimateProjection`
  calls `heatStressIndex`/`heatStressDanger`, and `get_herd_status` publishes
  both `thi` and the dynamic `heatThreshold`.
- The warning is consequential: `thermalFactor` drives yield/gain, health, a
  realized loss in cents, and warmth also feeds gestation loss.

## What is broken or missing

- **Rule disagreement (Medium).** `stressIsDangerous(thi, 'heat')` uses the fixed
  `HEAT_DANGER_THI = 80`, which is never equivalent to the dynamic rule at low
  humidity. Measured from the code:

  | RH | `THI(32 °C)` | `heatStressDanger(32)` | `stressIsDangerous(THI,'heat')` |
  |---|---|---|---|
  | 20% | 76 | true | false |
  | 30% | 78 | true | false |
  | 50% | 81 | true | true |
  | 70% | 84 | true | true |
  | 90% | 88 | true | true |

  A seeded seed-1 census over 365 days found **33** dynamic heat-danger days
  versus **78** fixed-THI-80 days, with **45 days where the two disagree**
  (e.g. day 93: `tMaxC 29.2`, RH 74.8, THI 81 → dynamic false, fixed true).
- **Warning/loss boundary edge (Low).** Because the dynamic threshold is
  evaluated at the rounded THI, a humid day can cross it slightly below 32 °C
  (seed 1 minimum `tMaxC` on a heat-danger day was 31.4 °C), while the tick's
  own heat penalty only switches on at `tMaxC >= 32`.
- `HEAT_DANGER_THI` and the `'heat'` branch of `stressIsDangerous` have no
  runtime caller; they are exported for API compatibility only (verified:
  tests pass, but `src/` only calls `stressIsDangerous` with `'cold'`).

## Fix

Make `heatStressIndex`/`heatStressDanger` the single heat authority and align
the tests: replace the fixed-only assertion in
`tests/unit/engine/w6-livestock-environment.test.ts` with a dynamic-threshold
assertion, and either delete `HEAT_DANGER_THI` (breaking API change) or redefine
`stressIsDangerous` so a `'heat'` call takes the same threshold authority. See
[findings-and-fixes.md](findings-and-fixes.md) F-1 and F-2.
