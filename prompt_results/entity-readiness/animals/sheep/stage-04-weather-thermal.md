# Stage 4 - Weather and thermal conditions (good and bad)

**Status: Partially functional (source-verified).** Seeded temperature and humidity
reach intake, health and flystrike, and shearing gives real relief. There is no
sheep-specific "heat window coming, shear now" alert; only the generic forecast
band and the herd heat-danger readout exist.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Daily temperature/humidity reach intake | tick | `weather.ts#weatherForRunDay` -> `livestock-ration.ts#heatIntakeFactor`/`#heatFactorForHerd` in `livestock-tick.ts#thermalReserveForHerd` and `livestock-husbandry.ts#herdDiscipline` | derived | heat notice | production/condition/health | source-verified |
| Intake slides 32 C -> 38 C (0.95 -> 0.7), humidity deepens | tick | `#HEAT_BANDS`, `#HEAT_INTAKE_FLOOR`, `#HEAT_HUMIDITY_*` | derived | notice text | sufficiency | source-verified |
| Shorn fleece recovers a share (20 C/heat) | `shear_wool`, `husbandry_task` | `#heatFactorForHerd` `shorn` lever with `SPECIES_HEAT_RECOVERY_SHARE.sheep = 0.5`; `shearReliefActive` | care stamps | relief note | intake | source-verified |
| Flystrike 0.4 unshorn vs 0.15 shorn in fly season | tick | `livestock-husbandry.ts#WELFARE_SPECIES_BANDS.sheep`, `#programmePenalties` (`FLY_SEASON_MIN_TEMP_C=27`) | health | "fly control not set" notice | health 0.4/0.15 per day; mortality 0.001/0 | source-verified |
| Cold/wind chill reaches thermal penalty | tick | `livestock-depth.ts#coldStressIndex`, `#stressIsDangerous`; `#thermalReserveForHerd` | derived | `COLD_STRESS_DANGER` notice | health/mortality | source-verified |
| Forecast band published | observation | `weather.ts#forecastWeatherWithConfidence`; `observe-alerts.ts#publishedForecastBand` | none | `weatherOutlook` | n/a | source-verified |
| Heat window disclosed in time to shear | observation | `observe-alerts.ts#copperRiskAlerts` has no sheep heat/shear alert; `enterpriseDailyOutput` is projection only | n/a | heat danger in herd detail only | n/a | source-verified |

## Trace

Weather is the largest exogenous input. For a sheep flock the same seeded day
feeds two independent legs: `thermalReserveForHerd` (health and mortality) and
`herdDiscipline` (intake, growth and yield). A shorn flock (within 120 days of a
recorded shear) recovers half of the heat-intake loss and drops flystrike from 0.4
to 0.15. Humidity at 55/70/80 % deepens the intake loss. Drought raises winter feed
need, and a full fleece in a hot humid spell is the worst case.

## Findings

- **SHP-05 (Low):** no proactive shear/heat-window alert for sheep. The generic
  `weatherOutlook` band is published, but nothing names `shear_wool` when a hot
  spell is forecast while the fleece is full. Fix: add a `sheep:heat-window:<herd>`
  domain alert in `observe-alerts.ts#copperRiskAlerts`'s sibling list when the
  7-day forecast peaks above `HEAT_BANDS.intakeOnsetC` and `shearReliefActive` is
  false, naming `shear_wool`/`husbandry_task shear`. Positive: alert appears two
  days before a 34 C spell. Negative: a shorn flock gets no alert.
