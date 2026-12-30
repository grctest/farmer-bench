# Stage 1 — Identity and profile

## Scope

The pest/disease is `white_mould` (disease, host `soybean`, 5/28 °C band, 380 degree-days, 16 h leaf wetness, 2,800¢/acre control, 0.55 efficacy, 0.22 max loss). Verify `PEST_PROFILES` loads `white_mould`, `cropIds` contains the host crop, `susceptibleStages` gate the pressure to the right growth stages, and `scout_field`/scouting expose the profile with state-derived numbers.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Registry identity | Exactly one `white_mould` key in `PEST_PROFILES`, at order between `gray_leaf_spot` and `fusarium_head_blight` | `src/farmbench/engine/pests.ts:339-510` (`#PEST_PROFILES`), entry at `397-410` | source-verified |
| Published fields | `kind:'disease'`, `cropIds:['soybean']`, `baseTempC:5`, `upperTempC:28`, `degreeDayThreshold:380`, `leafWetnessThresholdHours:16`, `actionThreshold:0.2`, `treatmentCostCentsPerAcre:2800`, `treatmentEfficacy:0.55`, `maxYieldLossPct:0.22`, `susceptibleStages:['flowering','grain_fill']` | `pests.ts:397-410` | source-verified |
| Host crop | `cropIds` contains `soybean`; no other crop carries a non-provisional disease on soybean | `pests.ts:401`; `profileForCropState` filter `pests.ts:530` | source-verified |
| Stage gate | `profileForCropState` filters by `susceptibleStages` when `options.stage` is given; `pestPressureComponents` zeroes out-of-stage pressure; `pestTreatmentDecision` takes `stageSusceptible` | `pests.ts:532-555`, `agronomy.ts:1010-1028`, `pests.ts:1116`, `field-work-advisory.ts:178-181` | source-verified |
| Authority | `profileForCropState` is the single selection authority; scouting delegates through `pestProfileForCrop` (`includeProvisional:true`) | `pests.ts:517`, `field-work-advisory.ts:97-113` | source-verified |
| Scouting exposure | `scout_field` returns `epidemiology.profileId`, `profileName`, `accumulatedDegreeDays`, `degreeDayThreshold`, `degreeDayShare`, `leafWetnessHours`, `actionThreshold`, `economicThreshold`, `treatment` | `field-work.ts:708-1060`; `field-work-advisory.ts:116-296` | source-verified |
| Tool visibility | `scout_field` domain `field_work`, phase `'*'`, `order:17.5`; `spray_field` domain `field_work`, phase `'M/A/E'`, `order:15`; both provider-visible (`placeholder` not set, schema generated via `schemaWithExtraArgs`) | `field-work.ts:348-360`, `708-720`; `tools/registry.ts:1006`, `1092`, `1208` | source-verified |
| Schema parity | `scout_field` schema admits `fieldId/field_id`, `zoneId/zone_id` (via fallback arg keys); `spray_field` schema admits `productId/product_id`, `rateLPerAcre/rate_l_ac`, `fieldId`, setup/ticket keys | `input-schema-fallbacks.json` `tools.scout_field`, `tools.spray_field`; `schema-extras.ts:17-43` | source-verified |
| No shadow registration | exactly one `name: 'scout_field'` and one `name: 'spray_field'` in `src/farmbench/tools/` | `field-work.ts:708`, `field-work.ts:348` | source-verified |

## Trace

1. `PEST_PROFILES` is a frozen module constant (`pests.ts:339`); `white_mould` is loaded at module init and imported by `agronomy.ts`, `crop-zones.ts`, `crop-completion-harvest.ts`, `observe-alerts.ts`, `observe-views.ts`, `beneficials.ts`.
2. `profileForCropState('soybean', components, {stage})` returns `white_mould` when the stage is `flowering` or `grain_fill`; it returns `undefined` at `vegetative`/`emergence` because of `susceptibleStages` (`pests.ts:532-555`). Because `white_mould` is the only non-provisional disease for soybean, disease-specific callers (`crop-zones.ts#cropWeatherStress`, `crop-completion-harvest.ts`, `observe-views.ts`) resolve to it deterministically.
3. `scout_field` (`field-work.ts:708`) reads `field.cropStand`, computes seeded pressure through `pestPressureComponents` (`agronomy.ts:915`), selects `pestProfileForCrop` (`field-work-advisory.ts:97`), and returns the `epidemiology` block with state-derived GDD (`stand.gddAccrued`), leaf wetness (from `fieldWeather`), and economic threshold (`pestTreatmentDecision` using the catalog crop value).
4. `spray_field` (`field-work.ts:348`) is phase-locked to `M/A/E`; `availableToolsForState` admits it for any state in those phases (no state gate beyond `isAgentAdmitted`).

## Verdict

**Fully functional (source-verified).** The profile identity is complete and matches the prompt's published numbers, the host crop is gated, and the stage gate is enforced in both the advisory and settlement paths. Scouting exposes the profile with state-derived numbers.

Caveat carried into stage 9: `scout_field` selects the profile by highest guild pressure; on soybean weeds always outrank disease, so the returned `epidemiology.profileId` is `waterhemp`, not `white_mould` (F-01/F-02). The identity data is correct; the profile *choice* in the walk is the defect.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `scout_field` (`field_work`/`scout`, phase `*`); `spray_field` (`field_work`/`spray`, phase `M/A/E`) | `field-work.ts:708`, `348` | source-verified |
| Exact schema | `schemaWithExtraArgs` — `scout_field` admits `fieldId`/`field_id`/`zoneId`/`zone_id`; `spray_field` admits `productId`/`product_id`, `rateLPerAcre`/`rate_l_ac`, `fieldId`, setup/ticket keys; `additionalProperties: false` | `schema-extras.ts:17-43`; `input-schema-fallbacks.json` `tools.*` | source-verified |
| Registration / availability predicate | `TOOL_REGISTRY` order 17.5 / 15; `availableToolsForState` filters by phase and `isAgentAdmitted`; no state prerequisite; not a placeholder | `registry.ts:882`, `1092` | source-verified |
| Handler | `scout_field` invoke; `spray_field` invoke | `field-work.ts:708`, `348` | source-verified |
| Engine mutation | profile constant only at this stage (no mutation) | `pests.ts:339-510` | source-verified |
| Scheduler / Night caller | `PEST_PROFILES` read by agronomy system at Night (`runTick`) | `tick.ts:88`; `agronomy.ts:1688` | source-verified |
| Persisted state & invariants | `PEST_PROFILES` is a frozen constant; no state field | `pests.ts:339` | source-verified |
| Observation / alert | `epidemiology.profileId` in scout payload; `pestPressure` advisory block | `field-work-advisory.ts:275-296`; `observe-views.ts:4598-4665` | source-verified |
| Ledger / NAV settlement | none at identity stage | — | source-verified |
| Exact source symbol | `PEST_PROFILES.white_mould`; `profileForCropState`; `pestProfileForCrop` | `pests.ts:397`, `517`; `field-work-advisory.ts:97` | source-verified |
| Evidence class | source-verified | — | — |
