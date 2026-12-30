# Stage 1 — Identity and profile

## Scope

`fusarium_head_blight` is a disease profile on `winter_wheat` and `barley` with a 5/30 °C band, 400 degree-days, 15 h leaf wetness, 2,400¢/acre treatment cost, 0.6 efficacy and 0.3 max loss. Verify `PEST_PROFILES` loads it, `cropIds` contains both hosts, `susceptibleStages` gates pressure to flowering, and `scout_field`/scouting expose the profile with state-derived numbers.

## Verdict: Fully functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile present with exact numbers | `src/farmbench/engine/pests.ts#PEST_PROFILES` (`fusarium_head_blight`, line 412) | source-verified | pass — `kind:'disease'`, `cropIds:['winter_wheat','barley']`, `baseTempC:5`, `upperTempC:30`, `degreeDayThreshold:400`, `leafWetnessThresholdHours:15`, `actionThreshold:0.16`, `treatmentCostCentsPerAcre:2400`, `treatmentEfficacy:0.6`, `maxYieldLossPct:0.3`, `susceptibleStages:['flowering']` |
| Host-crop gate | `pests.ts#PEST_PROFILES.fusarium_head_blight.cropIds` | source-verified | pass — both `winter_wheat` and `barley`; no other host |
| Stage gate | `pests.ts#profileForCropState` (line 517) | source-verified | pass — a stage outside `flowering` is skipped |
| One profile selection authority | `pests.ts#profileForCropState` | source-verified | pass — shared by `crop-zones.ts#cropWeatherStress`, `crop-completion-harvest.ts`, `field-work-advisory.ts#pestProfileForCrop`, `observe-views.ts#harvestExplainView`, `pests.ts#pestObservationAlerts` |
| Scouting exposes profile + state numbers | `tools/registry/field-work.ts#scout_field` (line 707) → `field-work-advisory.ts#pestEpidemiologyAdvice` (line 116) | source-verified | pass — returns `profileId`, `profileName`, `kind`, `accumulatedDegreeDays`, `degreeDayThreshold`, `degreeDayShare`, `todayDegreeDays`, `leafWetnessHours`, `actionThreshold`, `economicThreshold`, `treatment`, `advisoryOnly:true`; persisted infection pressure is preferred for disease profiles (`pressureSource:'persisted_infection'`) |
| Profile-only read outside registry | `field-work-advisory.ts#pestProfileForCrop` | source-verified | pass — reads the same `PEST_PROFILES` |
| Registration/availability | `tools/registry.ts#providerVisibleTools` (1006), `availableToolsForState` (1092), `exportToolSchemas` (1208) | source-verified | pass — `scout_field` is phase `*`, no prerequisite; `spray_field` phase `M/A/E`; `release_beneficials` phase `M/A/E`; all provider-visible, no placeholders |
| Persisted selection at harvest | `agronomy.ts#pestPressureComponents` / `crop-completion-harvest.ts:1299` | source-verified | pass — `settledPestProfileId` is stamped on Night and re-read by settlement |

## Operational trace

- **Public tool/action + schema:** `scout_field` (`field_work`, action `scout`, phase `*`), args `fieldId|field_id`, optional `zoneId|zone_id`.
- **Registration/availability predicate:** `TOOL_REGISTRY` entry order 17.5; `isAgentAdmitted` true; declared `phase:'*'`; no `available` / `prerequisite` gate.
- **Handler:** `tools/registry/field-work.ts#scout_field` → builds `pestPressureComponents`, selects `profileForCropState`, calls `pestEpidemiologyAdvice`.
- **Engine mutation / scheduler:** walk-based scouting writes a bounded 12-entry `field.scoutingHistory` (no Work Order; costs no cash/hours, unlike `scout_field_visit`).
- **Persisted state / invariants:** `FieldState.scoutingHistory[].treatment.{profileId,economicalThreshold,...}`; `assertCropStands` bounds `cropStand` fields.
- **Observation/alert:** `pestObservationAlerts` (see stage 9); `get_field_status` publishes a `pestPressure` desk read.
- **Ledger / NAV / scoring:** none for `scout_field`; the advisory read is not a settlement input.
- **Exact source symbol:** `src/farmbench/engine/pests.ts#PEST_PROFILES`, `#profileForCropState`.
- **Evidence class:** `source-verified`.

## Notes

- The profile is not provisional, so it is admitted by `profileForCropState` without `includeProvisional`.
- `profileForCropState` picks by pressure across all profiles for the crop; for `winter_wheat` and `barley` the only host profile is `fusarium_head_blight`, so there is no tie-break ambiguity today.
