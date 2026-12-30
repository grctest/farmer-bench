# Stage 1 — Identity and profile

## Scope

`gray_leaf_spot` is a `disease` on corn and corn_early with a 10/30 °C band, 480 degree-days, 12 h leaf wetness threshold, 3,000¢/acre control, 0.65 efficacy and 0.18 max loss.

## Trace

| Layer | Evidence | Source |
|---|---|---|
| Profile constants | `kind: 'disease'`, `cropIds: ['corn','corn_early']`, `baseTempC: 10`, `upperTempC: 30`, `degreeDayThreshold: 480`, `leafWetnessThresholdHours: 12`, `actionThreshold: 0.22`, `treatmentCostCentsPerAcre: 3000`, `treatmentEfficacy: 0.65`, `maxYieldLossPct: 0.18`, `susceptibleStages: ['vegetative','flowering','grain_fill']` | `src/farmbench/engine/pests.ts:382-397` |
| Single selector | `profileForCropState` filters by crop, excludes provisional unless requested, gates on `susceptibleStages`, honours a persisted profile id, breaks ties by insertion order (first maximum wins) | `src/farmbench/engine/pests.ts:517-565` |
| Scouting exposure | `scout_field` → `pestProfileForCrop` (`includeProvisional: true`) → `pestEpidemiologyAdvice` returns `profileId`, `profileName`, `kind`, `accumulatedDegreeDays`, `degreeDayThreshold`, `degreeDayShare`, `todayDegreeDays`, `leafWetnessHours`, `actionThreshold`, `economicThreshold`, `pressureSource` | `src/farmbench/tools/registry/field-work.ts:708-1070`; `src/farmbench/tools/registry/field-work-advisory.ts:102-289` |
| State-derived numbers | `scout_field` supplies `stand.gddAccrued`, `stand.infectionPressure`, field weather and catalog crop value to the advisory block | `field-work.ts:752-845`; `field-work-advisory.ts:139-196` |
| Persisted profile | Night settlement stamps `field.cropQuality.settledPestProfileId` from the selected profile | `src/farmbench/engine/agronomy.ts:1698-1727, 2105-2113` |
| Observation surface | `get_field_status` publishes `leafWetnessHours` and `infectionPressure`; `get_spray_stop_status` publishes resistance trajectory | `src/farmbench/tools/registry/observability.ts:724-748, 3031-3040` |

Registration: `scout_field` is one `field_work` entry (order 17.5, phase `*`, `schemaWithExtraArgs('scout_field','field_work',ZONE_SCOPE_PROPERTIES)`), `spray_field` one entry (order 15, phase `M/A/E`). `TOOL_BY_NAME` throws on duplicates.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed exactly once | pass | unique entries in `src/farmbench/tools/registry/field-work.ts` |
| Correct host crops | pass | `cropIds: ['corn','corn_early']`, both catalog crops exist |
| Correct stage gating | pass at the selector | `susceptibleStages` is enforced by `profileForCropState`; `cropWeatherStress` selects with the live stage |
| Correct constants | pass | all requested magnitudes match |
| Scouting exposes state-derived numbers | partial | `pestEpidemiologyAdvice` uses `stand.infectionPressure` for disease, but `scout_field` still chooses the profile from a weeds-dominated weather-blind scalar (GLS-03) |
| Healthy observation of the profile | pass | `get_field_status` returns `infectionPressure`/`leafWetnessHours` |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — identity/profile layer is complete and correct; the free scouting path mis-selects the corn profile (see GLS-03).
