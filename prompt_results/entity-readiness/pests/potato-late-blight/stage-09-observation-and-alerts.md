# Stage 9 — Observation and alerts

**Status:** PARTIAL (F-03, F-04)

## Claim

Observation publishes the blight pressure for potato, a cure grade forecast,
the crop spray window, scouting-based threshold alerts with `spray_field`
enabling hints, and the advisory pest-desk read with economic threshold. The
`scout_field` observation itself records a weather-blind generic pressure, so
the alert trigger and the displayed number can diverge from the persisted
disease pressure.

## Evidence matrix

| Surface | Anchor | What it discloses | Class |
|---|---|---|---|
| Field status read | `tools/registry/observability.ts:914`, `:1156` | `blightPressure` (and `field.cropQuality` read) | source-verified |
| Field observation | `observe-views.ts:5374` `cureForecast` | `cureForecast` with `predictedGrade`, `gradeRisk`, `curingDays`, `storability`, `enablingTools ['harvest_field','store_root_crop']` | source-verified |
| Field observation incident seam | `observe.ts:6152` `pestIncidentAdvisory` | Observation-only incident read rebuilt from scouting history; never a `FarmState` member | source-verified |
| Scouting observations | `scouting.ts:60` `scoutingTruth` | Disease truth uses persisted `stand.infectionPressure` (paid visits) | source-verified |
| Free scout tool | `field-work.ts` `scout_field` | Returns noisy `weeds/insects/disease` from **weather-blind** `pestPressureComponents(seed, day, field, crop, daysPlanted)` and stores them as the scouting entry `pressure` | source-verified |
| Economic threshold disclosed | `field-work-advisory.ts` `pestEpidemiologyAdvice` | `economicThreshold`, `actionThreshold`, `degreeDayShare`, `leafWetnessHours`, `treatment`; `pressureSource` declares `persisted_infection` or `degree_day` | source-verified |
| Threshold alert | `pests.ts:749` `pestObservationAlerts` → `observe-views.ts:7640` | Alert `pest:threshold:<field>:<profile>`, severity by pressure, `enablingTool: 'spray_field'`; `valueBasis` disclosed when a flat proxy is used; triggered by scouting-history pressure | source-verified |
| Spray window alert | `pests.ts:1421` `cropSprayWindowAlert` ← `observe-alerts.ts:1705` | `crop:spray_window:potato:<field>` with `deadlineDay`, `windowStartDay`, `actionPressure 0.3`, `treatmentCostCentsPerAcre 4200`, `enablingTool: 'spray_field'`; fires only in window and pressure ≥0.3 | source-verified |
| Forecast alert | `observe-alerts.ts:2499` `pestForecastAlerts` | One-day `pestDegreeDayPressure` forecast for each potato profile; late blight wins on equal data; advisory, `enablingTool: 'scout_field'` | source-verified |
| Pest desk read | `observe-alerts.ts:4616` | `pestPressure` block with `economicThreshold`, `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, `cropValueBasis`, `actionThreshold`, profile disclosure | source-verified |

## Finding

**F-03 (Medium):** `scout_field`'s recorded `pressure` and `disease` are the
generic weather-blind ramp (`pestPressureComponents` called with no profile, no
weather, no degree-days), while `epidemiology.treatment.currentPressure` is
`stand.infectionPressure`. The threshold alert and pinned history use the
generic number. The agent therefore sees two different "disease" values and may
treat the wrong one as truth.
