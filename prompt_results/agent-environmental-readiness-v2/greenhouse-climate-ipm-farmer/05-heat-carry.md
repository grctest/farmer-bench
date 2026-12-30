# 05 — Heat carry

## Scope

Do warm degree-hours reach crop quality on heat nights, and are forged mode or humidity arguments ignored?

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` says `greenhouseSettlementDiseaseFactor` carries accumulated warm degree-hours into crop quality on heat nights, so a cold heating night is not merely an observation. `lat.md/crops.md#Crop development` describes `dailyQualityProduct` and stress folding into crop quality.

## What works (source-verified)

- `greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:274-299`) adds `min(1, heatingLoad) · degreePressure · 0.25` on heat nights, where `heatingLoad = max(0, setpointC − outside)/10` and `degreePressure = min(1, degreeHours / DEGREE_HOUR_PRESSURE_SCALE)` (`DEGREE_HOUR_PRESSURE_SCALE = 600`). It is only nonzero when `mode === 'heat'`.
- `advanceGreenhouseNight` resets `degreeHours` each Night to `max(0, inside − 10)` when the bill is paid, so the carry tracks the latest Night rather than the whole season.
- `src/farmbench/engine/agronomy.ts:1778-1786` multiplies the settled disease factor into `fieldPestQuality`, whose result feeds `pestQ` and the crop quality settlement path. `greenhouseDiseaseFactorForDay` and `greenhouseDiseaseFactor` are also used by the nursery/transplant health path (`src/farmbench/engine/transplants.ts:531`).
- Forged argument handling: `setGreenhouseClimate` validates the mode enum and the setpoint/targetHumidity ranges, so an unknown mode or out-of-range target is refused with `VALIDATION_ERROR` and the state is unchanged. A caller-supplied `humidityPct` or `degreeHours` key is not accepted as a state write.

## What is broken or missing for an AI agent

1. **The heat-carry magnitude is capped at ≤1.25%.** With `setpointC ≤ 40`, `inside − 10 ≤ 30`, so `degreePressure ≤ 0.05` and the added disease multiplier is at most 0.0125. In the probe, a day-1 heat night (setpoint 20, 10 degree-hours) moved `fieldPestQuality` from 0.8149 to 0.8115 (−0.0034); a setpoint-40, 30-degree-hour night moved it to 0.8048 (−0.0101). The seam is real but cannot materially price a heating decision through quality unless `DEGREE_HOUR_PRESSURE_SCALE` is lowered relative to the achievable degree-hour range.
2. **The degree carry is lost when the energy bill is unpaid.** `advanceGreenhouseNight` keeps the previous `degreeHours` when `paid` is false, so a free short-cash heating night contributes nothing to quality while still leaving the mode at heat (F2).
3. **Same weather-source mismatch as stage 3.** `greenhouseSettlementDiseaseFactor` reads raw `dailyWeather` for outside temperature and humidity while the night pass used `weatherForStateRead` (F3).

## Runtime probe (seed 1)

`probes/probe-heat-carry.seed1.ts` → `probes/probe-heat-carry.seed1.out`:

| Case | humidity factor | settlement factor | quality with | quality baseline | Δ |
|---|---|---|---|---|---|
| heat, day 1 cold night, setpoint 20, 10 dh | 1 | 1.00417 | 0.81152 | 0.8149 | −0.00338 |
| closed, day 1, 10 dh | 1 | 1.0 | 0.8149 | 0.8149 | 0 |
| heat, day 200 warm night, 10 dh | 1 | 1.00027 | 0.79978 | 0.8 | −0.00022 |
| heat, day 1, setpoint 40, 30 dh | 1 | 1.0125 | 0.80484 | 0.8149 | −0.01006 |
| heat, day 1, RH 90, 30 dh | 1.5562 | 1.5687 | 0.51947 | 0.8149 | −0.29543 |

Forged arguments from `probes/probe-mode-night.seed1.out`:

- `humidityPct: 5` alongside a valid climate call → `OK`, state `humidityPct` stays 70 (silently ignored).
- `degreeHours: 600` → `VALIDATION_ERROR`, state unchanged.
- `mode: 'turbo'` → `VALIDATION_ERROR`, state unchanged.
- `targetHumidityPct: 10` → `VALIDATION_ERROR`, state unchanged.

## Verdict for this stage

**Works but weakly calibrated.** Warm degree-hours do reach settlement quality on heat nights (and only on heat nights), and forged mode/humidity inputs cannot mutate state. The quality effect is bounded to ~1.25% maximum, so the heating cost is unlikely to be justified by quality alone. Fix F3 for consistency; revisit the scale if the lens is meant to make heat-at-night a meaningful economic choice.

