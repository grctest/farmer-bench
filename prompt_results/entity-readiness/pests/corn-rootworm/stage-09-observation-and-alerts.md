# Stage 9 — Observation and alerts

## Scope

Scouting observations, `scout_field`, `buildObservation` and threshold alerts disclose current pressure, the economic threshold, the stage window and the next enabling tool; a hidden outbreak is agent friction.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| `scout_field` | phase `*`, domain `field_work`; returns `weeds`, `insects`, `disease`, `pestQuality`, `expectedLossPct`, `epidemiology{profileId, profileName, kind, degreeDayThreshold, degreeDayShare, actionThreshold, economicThreshold, treatment, forecast}`, `advice` | `field-work.ts:708-1065`; `field-work-advisory.ts:116-289` | `source-verified` |
| Observation read | `fieldDecisionProjection` publishes a `pestPressure` block (`profileId`, `pressure`, `actionThreshold`, `economicThreshold`, `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, `treatmentCostCentsPerAcre`, `cropValueCentsPerAcre`/basis, `degreeDayShare`, `basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool: 'scout_field'`), only when scouting history pressure > 0 | `observe-alerts.ts:4600-4670` | `source-verified` |
| Threshold alert | `pestObservationAlerts` emits `pest:threshold:<field>:<profile>` with `enablingTool: 'spray_field'` when `pestTreatmentDecision(...).treat`; severity high at ≥ 0.55 | `pests.ts:749-833` | `source-verified` |
| Alert wiring | `pestObservationAlerts(state, catalog)` merged into the observation alert set; `pestForecastAlerts(state, seed)` beside it | `observe-views.ts:7640-7641` | `source-verified` |
| Incident read | `pestIncidentAdvisory` rebuilt from persisted scouting history on each field | `observe.ts:6152`; `pests.ts:217-247` | `source-verified` |
| Quality visible | observation publishes `cumulativeQuality` and `qualityHistory` | `observe-views.ts:4312-4319, 4588` | `source-verified` |
| Stage window | `susceptibleStages` / `stageSusceptible` are **not** in the scout/epidemiology or observation payloads | `field-work-advisory.ts:275-289` | `source-verified` (F-06) |
| Forecast alert | `pestForecastAlerts` passes one-day degree-days (`min(upper, meanC) - base`) into `pestDegreeDayPressure` (which divides by the 550-DD threshold), so pressure stays ~0.01-0.02 and never exceeds the ~0.2 action threshold | `observe-alerts.ts:2445-2515` | `source-verified` (F-04) |

## Trace

1. `scout_field` computes `pestPressureComponents`, resolves `profileForCropState`, computes `quality=fieldPestQuality(...)`, calls `pestEpidemiologyAdvice` -> `pestAdvisoryPressure`/`pestTreatmentDecision`, appends a `scoutingHistory` entry with `treatment:{treat,economicThreshold,currentPressure,profileId}`, and returns the read.
2. `buildObservation` merges `pestObservationAlerts` (above-threshold -> `spray_field`) and `pestForecastAlerts` into `alerts`, and `fieldDecisionProjection` adds the `pestPressure` advisory read.
3. An unscouted field publishes no `pestPressure` block (only when scouting pressure > 0) and no threshold alert (by design: scouting is the trigger). `pestIncidentAdvisory` is also empty without scouting history.

## Verdict

**Partially functional (source-verified).** The core pressure/threshold/enabling-tool disclosure is present. The stage window is not exposed (F-06) and the forecast alert is effectively dead (F-04).

## Findings

- F-06 (Low): `susceptibleStages` / current stage susceptibility not exposed.
- F-04 (Medium): `pestForecastAlerts` cannot fire at the current degree-day scale.
