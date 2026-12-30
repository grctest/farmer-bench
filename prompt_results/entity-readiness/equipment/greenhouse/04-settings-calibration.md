# 4. Settings and calibration

Setpoints are the control surface: `mode` (`vent` | `heat` | `closed`),
`setpointC`, `targetHumidityPct`. There are **no** irrigation or
lighting/energy setpoints.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Setpoints persist to `field.greenhouseClimate` | `setGreenhouseClimate` (`greenhouse-climate.ts:180`) → `withClimate` | pass |
| Stored values drive night math | `advanceGreenhouseNight` reads `climate.mode`, `climate.targetHumidityPct ?? 70` (`:507`) | pass |
| Stored values drive disease | `greenhouseDiseaseFactor` reads stored `humidityPct` + `beneficialReleases` | pass |
| Out-of-range fails safely | `VALIDATION_ERROR` before any state write; tool returns original `state` | pass |
| Missing setpoint | tool default `numberArg(input,'setpointC',18)` (`greenhouse.ts:94`) → silently 18 | low friction |
| Missing humidity target | tool default `70` overrides engine `climateTargetHumidity` (`:78`) → resets a stored target | **F-05** |
| Row range | `assertGreenhouseState` (`invariants-extra.ts:1252`) checks mode, 2..40, 0..100 humidity, 30..95 target, 0..40 sticky, release cap | pass |
| Caller cannot declare free perfect climate | no caller humidity/degreeHours; humidity only drifts from weather + mode | pass |
| Cost observable | `CLIMATE_ENERGY_CENTS` (`:27`) is not in status or observation | **F-08** |
| Irrigation / lighting setpoints | absent from `setGreenhouseClimate` signature and schema | **F-08** |
| Night energy charge | `chargeGreenhouseEnergyOrNotice` (`:346`) debits `utilities`, credits `cash`; unpaid → `GREENHOUSE_ENERGY_UNPAID` notice (no overdraft) | pass |

## Source-derived cost examples

- `vent` 400 c, `closed` 800 c, `heat` 2,400 c per night × `energyFactor`
  (`1 + min(1, max(0, setpoint − outsideMean)/10)` in heat).
- A full year on heat at setpoint 18 on a mild year is ≥ 876,000 c; on a cold
  year up to 1,752,000 c.

## Result

**Partially functional** (source-verified).
