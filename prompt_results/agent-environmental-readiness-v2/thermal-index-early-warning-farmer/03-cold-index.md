# Stage 3 - Cold index

`coldStressIndex`, the wind-chill danger band and threshold.

## What works

- `coldStressIndex(tempC, windMps)` (`livestock-depth.ts:284-296`) is the NWS
  wind chill in C, returning the air temperature below the calm-wind cut (1.34
  m/s) so a calm cold day is not flagged as windy, and rounding to whole C.
- `COLD_DANGER_WINDCHILL_C` = -12 is the published NWS hypothermia-onset band
  (`livestock-depth.ts:256`), and `stressIsDangerous(windChillC, 'cold')` is
  `windChill <= -12` (`298-305`).
- The cold index is live and consequential: `thermalReserveForHerd`
  (`livestock-tick.ts:241-252`) computes wind chill from `tMinC` and `windMs`,
  adds a health penalty and mortality when the wind chill is dangerous and
  below air temperature (scaled by shelter), and posts a
  `COLD_STRESS_DANGER` notice naming shelter or windbreak. The observation and
  status publish the same value (`observe-views.ts:3555-3566`,
  `foundation.ts:578-587`).
- Shelter mitigation is real (`mitigateThermalLoad`, `shelterThermalRelief`),
  and the windbreak relief cuts the added wind component.

## What is broken or missing

1. **Integer rounding at the threshold.** `coldStressIndex` rounds to whole C,
   so a true wind chill of -11.5 C is published as -12 and flagged dangerous.
   The band is off by up to 0.5 C; minor but it makes the flag non-monotone in
   the raw index.
2. **The cold flag is the only one with a live `stressIsDangerous` caller**;
   the heat branch is dead (stage 2), so the shared helper is half-used.
3. **No per-species cold threshold.** `COLD_DANGER_WINDCHILL_C` is one band for
   every species, while heat has a species table
   (`heatFactorForHerd`); a broiler and a beef cow share one cold threshold.

## Fixes

- Keep the unrounded index for threshold comparison and round only for display.
- Add a species-aware cold band (or publish that the NWS band is species-neutral).
- Use or remove the dead heat branch.
