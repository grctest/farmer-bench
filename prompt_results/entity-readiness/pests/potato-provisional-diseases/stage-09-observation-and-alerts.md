# Stage 9 — Observation and alerts

## Scope

Whether scouting observations, `scout_field`, `buildObservation` and threshold alerts disclose the
current pressure, economic threshold, stage window and next enabling tool.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Scouting returns pressure + economic threshold | PASS | `scout_field` (`field-work.ts:708-1080`) returns `epidemiology` with `profileId`, `profileName`, `degreeDayThreshold`, `degreeDayShare`, `todayDegreeDays`, `leafWetnessHours`, `economicThreshold`, `treatment.treat`, `treatment.netBenefitCentsPerAcre` | source-verified |
| Scouting discloses provisional provenance | **FAIL** | `pestEpidemiologyAdvice` return (`field-work-advisory.ts:265-294`) has no `provisional`/`label`; `field-work.ts` does not decorate it. So at emergence the `epidemiology` block can name `potato_pvy` without marking it provisional | source-verified |
| Persisted observation discloses provisional | PARTIAL | `fieldRiskProjection.thresholdStatus.provisional` (`observe-views.ts:4800`) and `pestPressure` desk alert (`observe-alerts.ts:4664`) use `pestProfileDisclosure`; but `fieldRiskProjection`/`pestPressure` use `includeProvisional: true` and only appear when scouting history pressure > 0 | source-verified |
| Threshold alert fires for PVY/blackleg | **FAIL** | `pestObservationAlerts` (`pests.ts:749`) calls `profileForCropState(..., {stage})` WITHOUT `includeProvisional` (`pests.ts:789-796`). At emergence the selector returns undefined → no alert; at vegetative it names `potato_late_blight`, never PVY/blackleg | source-verified |
| Next-day forecast alert | PARTIAL | `pestForecastAlerts` (`observe-alerts.ts:2445-2528`) iterates all profiles for the crop (including provisional), publishes `provisional` + `label` + `advisoryOnly: true`, `enablingTool: 'scout_field'`. At emergence it can name PVY or blackleg based on weather, but the alert is advisory-only and no settlement follows | source-verified |
| Stage window disclosed | **FAIL** | `susceptibleStages` is not in any observation/advice payload for the provisional profiles; `CROP_SPRAY_WINDOWS` (`pests.ts:1350-1418`) only has `dry_bean`, `sunflower`, `barley`, `potato_late_blight` | source-verified |
| Next enabling tool disclosed | PARTIAL | Alert objects carry `enablingTool` (`spray_field` for threshold alerts, `scout_field` for forecast); `sprayThresholdBlock` refusal returns `scout_field`/`scout_field_visit`; scouting `advice` string suggests hold/rescout/spray but no explicit tool id in the `epidemiology` block | source-verified |
| `buildObservation` publishes alerts | PASS | `observe-views.ts:7640-7642` includes `pestObservationAlerts` and `pestForecastAlerts`; `observe.ts:6153` adds `fieldDecisionProjection` | source-verified |

## Trace

- `scout_field` → `pestEpidemiologyAdvice` → return appended as `epidemiology` in tool data;
  `scoutingHistory` record gets `treatment.profileId`.
- `buildObservation` → v6 views → `allAlerts` → `pestObservationAlerts` + `pestForecastAlerts`;
  field observation → `fieldDecisionProjection` → `thresholdStatus`.
- No alert or field read publishes a PVY/blackleg stage window or a PVY/blackleg-specific
  treatment-cost/ledger line.

## Stage verdict

**Partially functional** — the raw advisory numbers and forecast disclosure exist, but the
scouting block omits the provisional label, the live threshold alert cannot fire for either key,
and neither stage window nor entity-specific cost is disclosed.
