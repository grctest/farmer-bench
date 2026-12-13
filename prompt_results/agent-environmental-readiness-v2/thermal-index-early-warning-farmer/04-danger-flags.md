# Stage 4 - Danger flags

`stressIsDangerous`, threshold crossings, and when warnings fire.

## What works

- `stressIsDangerous(index, kind)` (`livestock-depth.ts:298-305`) is a small
  pure predicate: heat `>= HEAT_DANGER_THI` (80), cold `<= COLD_DANGER_WINDCHILL_C`
  (-12).
- The cold flag is consumed by the tick (`livestock-tick.ts:245`) and both
  readouts; the heat flag is computed by `heatStressDanger` in the readouts.
- Notices fire with the same bands: `COLD_STRESS_DANGER` from the tick
  (`livestock-tick.ts:303-315`), and the alert map routes it to
  `manage_livestock` (`observe-alerts.ts:3864`).

## What is broken or missing

1. **The two heat rules disagree.** `heatStressDanger` is exactly `T >= 32`,
   while `stressIsDangerous(thi, 'heat')` is `THI >= 80`. Examples from the
   formulas: 30 C at 90% RH gives THI ~84 (danger by THI, false by the
   temperature rule), and 32 C at 30% RH gives THI ~78 (false by THI, true by
   the temperature rule). The readouts publish the THI and the
   temperature-based flag side by side.
2. **The THI heat rule is unreachable.** No caller passes `'heat'` to
   `stressIsDangerous` anywhere in `src/`, so `HEAT_DANGER_THI` never decides
   anything at runtime.
3. **No warning for the approaching band.** The flags are instantaneous; there
   is no "next day crosses the danger band" alert except the broiler/feedlot
   heat-window alerts (which cover only heat and only two species).
4. **The cold flag has no hysteresis.** A day hovering around -12 C toggles the
   danger flag and notice every tick.

## Fixes

- Pick one heat authority and label each flag with its basis
  (`basis: 'dry-bulb-32C' | 'thi-80'`).
- Use or remove the dead heat branch and `HEAT_DANGER_THI`.
- Add a forecast crossing alert for both heat and cold with an enabling tool.
- Add a small hysteresis band for the cold danger flag.
