# 05 — Wind-chill danger

## Scope

`coldStressIndex`, `stressIsDangerous`, and whether dangerous thresholds
surface before losses.

## What the design says

- `lat.md/nutrient-herd-detail.md#Reserves and mortality`: "Heat and cold
  warnings align with the tick's own bands via `HEAT_DANGER_THI` (80) and
  `COLD_DANGER_WINDCHILL_C` (−12 C)".
- `lat.md/weather.md#Daily weather`: seeded wind per day.
- `lat.md/livestock-systems.md#Welfare and husbandry`: thermal updates for one
  herd tick.

## What works

- `coldStressIndex` (`src/farmbench/engine/livestock-depth.ts:290`) implements
  the NWS wind-chill formula; below 1.34 m/s the index is the air temperature.
  `stressIsDangerous(index, 'cold')` thresholds at −12 °C.
- Probe values (seed 1): (−10, 0) → −10 (not dangerous); (−10, 12) → −21
  (dangerous); day 276 (−6.3, 11.9) → −16 (dangerous); 48 dangerous days in
  the seed-1 winter, 0 outside it.
- The tick reads the same index and applies the danger:
  `thermalReserveForHerd` adds a wind-chill health/mortality term and emits
  `COLD_STRESS_DANGER` at Night. Its message names the shelter/windbreak lever.
- The observation and `get_herd_status` publish `windChillC`, `coldDanger` and
  the −12 threshold (`thermal.coldThreshold`), and the per-herd block shows
  the `shelterKind` (`get_herd_status`).
- Shelter relief makes the warning actionable: `shelterThermalRelief` maps
  open/shelter/windbreak/barn to 1 / 0.35 / 0.6 / 0.1 cold factors (probe:
  0.49 vs 0.005 health penalty/tick on day 276).

## What is broken or missing

- **No alert.** `observe-alerts.ts` has no cold branch for herds (only the
  layer/feedlot heat windows and the cold-wet newborn check). On day 276 with
  `coldDanger: true`, `get_observation.alerts` has no entry for the herd. The
  only surface is the per-herd field and a Night notice, which arrives after
  the day's penalties.
- **No forecast wind-chill.** `get_weather_forecast` returns tMinC + windMs;
  the derived `coldStressIndex` and a danger band are not in the forecast, so
  the agent cannot see a dangerous night before it happens without
  reimplementing the NWS formula.
- **Mortality is near-cosmetic while health is over-applied (F-05).**
  `adjustedHealthPct` subtracts `thermalHealthPenalty` every tick (4×/day),
  while `settleMortality` adds `thermalMortality / 4` only on the single Night
  tick. Probe day 276: open herd `thermalHealthPenalty = 0.49/tick` (1.96/day)
  vs `thermalMortality = 0.000245/day` (0.000061/night → ~0.03 head over the
  season for 10 head). The health leg does the damage; the mortality band is
  ~16× smaller than the published per-day band.
- **The warning is not linked to ration demand.** The cold uplift keys only on
  `tMinC < 0`; a dangerous wind-chill day above 0 °C would not raise demand
  (latent gap in seed 1, where all dangerous days are < 0).
- **Full-tick observation is not enough to act on** — the agent must read the
  per-herd array (or get_herd_status) every day; default alerts never mention
  it.

## How to fix

- Add a forecast cold alert in `observe-alerts.ts` (1–5 days, like the feedlot
  heat window) using `coldStressIndex(tMinC, windMs)` and
  `stressIsDangerous(..., 'cold')`, naming `manage_livestock` (shelter) and
  `manage_water_ops` (freeze).
- Publish `windChillC` and `coldDanger` in the forecast band.
- Align the health and mortality units: divide `thermalHealthPenalty` by 4 for
  non-Night ticks (or multiply on Night), or use one per-day convention in
  both places.
- Consider scaling the dangerous wind-chill mortality so a warning is backed
  by meaningful loss, given the 10.5-point health band.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **the index and threshold are correct; the warning is not
  surfaced proactively and its mortality is negligible.** F-05.
