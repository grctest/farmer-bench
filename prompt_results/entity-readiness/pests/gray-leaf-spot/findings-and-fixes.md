# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/pest-03-gray-leaf-spot.md`. Evidence class: `source-verified` only. No runtime probe was run.

Resolved-and-not-re-reported (re-checked in source): `pestSettlementEconomics` reaches harvest; `pestObservationAlerts` publishes; `pestCropValueCentsPerAcre` supplies the alert crop value and is reused at harvest (`crop-completion-harvest.ts:1481`); `pestSettledValueFactor` applies the profile loss factor; `MIN_SUPPRESSION` is the shared beneficial floor; `projectResistanceTrajectory` remains advisory-only by design. The degree-day band remains an advisory scale (V-03), not a gate.

## Findings (ranked)

### GLS-01 — High — the persisted settlement profile can be a non-disease guild, corrupting the harvest price

- **Where**: `src/farmbench/engine/agronomy.ts:1698-1727` selects `settledProfile` from `{...pressureComponents, disease: max(pressureComponents.disease, infectionPressure)}` and stamps it unconditionally into `field.cropQuality.settledPestProfileId` (`agronomy.ts:2105-2113`). `pestPressureComponents` (`agronomy.ts:915-1028`) starts from `{weeds:0.1, insects:0.08, disease:0.05}` plus growth; with a weather-only call (`agronomy.ts:1688-1696`) weeds dominate (`~0.36` vs `~0.25` disease) on any dry day, so the stamp becomes `waterhemp` (corn) or `corn_rootworm`. At harvest `profileForCropState(..., { persistedProfileId })` returns that id **before** any crop-stage or guild filter (`pests.ts:517-540`).
- **Why it matters**: in `crop-completion-harvest.ts:1266-1284` the returned profile is not `kind === 'disease'`, so `diseaseSeverityYieldFactor` uses the default `maxYieldLossPct = 0.25` instead of gray leaf spot's `0.18`. `settlementProfile` then is the non-disease profile, so `pestValueFactor = pestSettledValueFactor(profile, infectionPressure)` (`:1443-1460`) multiplies an extra `1 − pressure × 0.30` on top of the disease factor. At pressure 1 the intended 0.82 value factor becomes 0.75 × 0.70 = 0.525. `lot.pestEconomics.profileId` also reports the wrong pest (`waterhemp`). The same code exists in `crop-zone-commit.ts:637-680`.
- **Fix**: in `agronomy.ts` stamp the profile only for the guild that carries real pressure (e.g. select the disease profile for `settledPestProfileId`, or store a `{kind, id, pressure}` record), and in `crop-completion-harvest.ts`/`crop-zone-commit.ts` accept a persisted id only when `profile.kind === expectedKind` (disease for the disease block). Alternatively remove the unconditional early return in `profileForCropState` for mismatched guilds.
- **Positive regression**: a dry-day corn field with `infectionPressure = 0.6` and a `waterhemp` stamp settles `diseaseFactor = 1 − 0.6×0.18`, `pestValueFactor = 1`, and `pestEconomics.profileId === 'gray_leaf_spot'`.
- **Negative regression**: a field with no disease pressure computes no pest value factor regardless of the persisted id; a test that forces `persistedProfileId: 'waterhemp'` with disease pressure must fail if the guild check is reverted.

### GLS-02 — High — management-zone corn harvest never receives gray leaf spot pressure

- **Where**: `src/farmbench/engine/crop-zone-commit.ts:632-650` reads `zone.cropStand.infectionPressure` for the corn/zoned disease block and `:595-610` for leaf wetness. `crop-zones.ts#cropWeatherStress` computes the pressure, but `agronomy.ts:2013-2015` applies `withStandTelemetry` only to the whole-field `cropStand`; the zone tick passes `diseaseFactor = 1` into `fieldPestQuality` (`agronomy.ts:2277-2286`). No code writes `infectionPressure`/`leafWetnessHours` to a zone stand.
- **Why it matters**: a corn field with any management zone (a first-class spatial mode) harvests with `diseasePressure = 0`, so gray leaf spot costs zero yield and zero grade; the entity is simulated only on whole-field fields.
- **Fix**: in the zoned quality closure, compute the zone return from `cropWeatherStress` (or a zoned injection of `localWeather` + `zoneStand.gddAccrued` + zone history) and write `infectionPressure`/`leafWetnessHours` back onto each zone stand, then pass the zoned `diseaseFactor` to `fieldPestQuality`.
- **Positive regression**: the same stand/weather on a zoned corn field and a whole-field corn field produce the same `infectionPressure`, disease loss and grade.
- **Negative regression**: an explicit check that a zone stand carries `infectionPressure` after a wet tick must fail if the telemetry write is removed.

### GLS-03 — High — free `scout_field` profiles corn from a weeds-dominated scalar, blocking the fungicide gate

- **Where**: `src/farmbench/tools/registry/field-work.ts:752-782` builds `components = pestPressureComponents(seed, day, fieldId, cropId, daysPlanted)` with **no weather, no degree-days and no `infectionPressure`**, then `pestProfileForCrop` selects the max guild (`pests.ts:517`). On corn the weed growth term (`agronomy.ts:948-960`) dominates, so the profile is `waterhemp`, the scouting record is written with `focus: 'weed'` and `treatment.profileId: 'waterhemp'` (`field-work.ts:938-960`). `sprayThresholdBlock` (`field-work-resistance.ts:118-200`) requires the latest record's guild to match the spray guild, so a fungicide (disease) finds no match and returns `ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED`.
- **Why it matters**: the documented free loop ("scout, then treat when above threshold") does not unlock a gray leaf spot fungicide during emergence/vegetative/flowering; the agent is bounced to a paid `scout_field_visit` (the only path that injects `stand.infectionPressure`, `scouting.ts:81-86`) or must wait for grain_fill. This is also why the recorded scouting treatment decision is computed for waterhemp, not the disease.
- **Fix**: in `scout_field`, build the profile-sensitive inputs from persisted disease state (`infectionPressure`) and the field's degree-day share, and/or write one scouting record per guild (disease record when `stand.infectionPressure > 0`). In `sprayThresholdBlock`, treat any fresh scouting record with a treatment decision for the matching guild (or `treatment: null` with the guild pressure) as a match.
- **Positive regression**: `scout_field` on a wet flowering corn stand with `infectionPressure = 0.5` records `treatment.profileId === 'gray_leaf_spot'`, and `spray_field` with `fungicide-generic` is admitted.
- **Negative regression**: a dry stand or a different-guild record does not unlock the fungicide; the `SCOUT_REQUIRED` rejection must persist when no disease scout exists.

### GLS-04 — Medium — the threshold alert scalarizes scouting pressure and can name corn rootworm instead of gray leaf spot

- **Where**: `src/farmbench/engine/pests.ts:787-812` computes `pressure = pestScoutingAccumulatedPressure(history)` and calls `profileForCropState(crop, {weeds: pressure, insects: pressure, disease: pressure}, {stage})`. Insertion order makes `corn_rootworm` win the tie at emergence/vegetative; gray leaf spot wins only at flowering/grain_fill.
- **Why it matters**: the live threshold alert never reads `stand.infectionPressure`, and on corn during vegetative the agent is told the wrong disease/pest. Combined with GLS-03, the alert may not correspond to the scouting record the agent just took.
- **Fix**: compute a per-guild pressure (disease from `stand.infectionPressure`, insect/weed from their own components) and pass that to `profileForCropState`, rather than a single scalar.
- **Positive regression**: a corn field at vegetative with `infectionPressure` over the economic threshold emits `pest:threshold:<field>:gray_leaf_spot`; at flowering the same reading does too.
- **Negative regression**: a field with only insect pressure emits the insect alert.

### GLS-05 — Medium — the next-day forecast alert can never fire for gray leaf spot

- **Where**: `src/farmbench/engine/observe-alerts.ts:2473-2510`: `degreeDays = max(0, min(profile.upperTempC, meanC) − profile.baseTempC)` (one day's value) is passed to `pestDegreeDayPressure`, which divides by the season 480-DD threshold. For gray leaf spot the maximum possible share is `20 / 480 = 0.042`, and wetness is clamped to 1, so pressure ≤ 0.042 against `actionThreshold = 0.22`; the `best.pressure <= best.threshold` guard always continues.
- **Why it matters**: the weather-driven early-warning surface is dead for the entity; an agent that follows the observation alert stream is only warned after scouting.
- **Fix**: pass `stand.gddAccrued + forecastDegreeDays` (or a day-scaled threshold) to the forecast pressure, as the sibling rootworm report recommends.
- **Positive regression**: a late-season corn field with accumulated degree days and a wet warm forecast emits `pest:forecast:<field>:gray_leaf_spot` with `enablingTool: 'scout_field'`.
- **Negative regression**: an early/cold field emits no forecast alert.

### GLS-06 — Medium — a weather-washed fungicide still gets the full disease-pressure cut

- **Where**: `src/farmbench/engine/crop-zones.ts:2083-2100` applies `* (recentFungicide ? 0.3 : 1)`, where `recentFungicide` comes from `sprayControlRecently` (`crop-zones.ts:2140-2175`) — any completed fungicide within 21 days. `sprayRainWashoffFactor` is computed at completion (`crop-operations.ts:1109-1130`) and folded into `efficacyFactor`, but `efficacyFactor` only feeds the weed seedbank and resistance bump (`crop-operations.ts:1234-1255`); it is never persisted onto the field or order for the disease path.
- **Why it matters**: a rain event inside the 2 h rainfast window for `fungicide-generic` cannot reduce disease control; the efficacy cut exists only on paper. A wet-season agent pays 3,000¢/acre for an effective-looking reduction.
- **Fix**: persist the completed spray's `efficacyFactor` (e.g. on `effectData.sprayEfficacy` or `field.lastSprayEfficacy`) and multiply the disease reduction by it in `cropWeatherStress`; have `sprayControlRecently` return the persisted factor rather than a boolean.
- **Positive regression**: a fungicide completed with a high washoff factor leaves a smaller disease-pressure reduction than one completed dry.
- **Negative regression**: a dry spray keeps the full 0.3 multiplier; removing the factor returns the old behavior.

### GLS-07 — Medium — infection pressure has no accumulation memory and persists a stale value

- **Where**: `src/farmbench/engine/crop-zones.ts:2083-2098` recomputes pressure from the single current day's `leafWetnessHours`; there is no accumulator across days. `agronomy.ts:2013-2015` writes telemetry only when `infectionPressure > 0`, so a dry day leaves the last wet-day value on the stand.
- **Why it matters**: an outbreak cannot build over consecutive wet days (a single dry day drops the live term to 0), and the persisted pressure read by the agent (and by harvest) is the last positive day's value, potentially weeks stale. A fungicide's 21-day ×0.3 multiplier is the only memory in the model.
- **Fix**: keep a bounded daily accumulator on the stand (e.g. `infectionPressure = decay × prior + daily`, with decay) and always write the value (including 0) so the agent sees the decay.
- **Positive regression**: a sequence of wet days raises the stand pressure monotonically; a dry day decays it rather than resetting or freezing it.
- **Negative regression**: two identical weather days produce the same pressure; a missing seam behaves neutrally.

### GLS-08 — Medium — no beneficial profile targets gray leaf spot, and the scouting helper ignores a release settlement credits

- **Where**: `src/farmbench/engine/beneficials.ts:19-45` publishes only `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` targets. `field-work.ts:799-804` calls `beneficialFieldFactor(field, clock, profile.id)`; when the selected profile is `gray_leaf_spot` this returns 1 even if a `corn_rootworm`-targeting release is active. Settlement uses `cropRelevantBeneficialSuppression` with all pressured guilds (`agronomy.ts:1755-1772`), which would credit that release.
- **Why it matters**: the prompt's "next enabling tool (a spray work order or a beneficial release)" has no biological arm for this disease, and the scouting read can disagree with settlement for the same field.
- **Fix**: either add a disease-targeting beneficial (e.g. a microbial/biofungicide profile) or document that gray leaf spot has no biological control; and in `scout_field` call `cropRelevantBeneficialSuppression(field, cropId, clock, pressuredIds)` instead of `beneficialFieldFactor(..., profile.id)`.
- **Positive regression**: a corn field with a corn-rootworm release and disease-only pressure shows identical suppression in `scout_field` and settlement.
- **Negative regression**: a release targeting nothing on the crop still returns 1 in both paths.

### GLS-09 — Low — the stage window is not exposed to the agent

- **Where**: `src/farmbench/tools/registry/field-work-advisory.ts:182-289` computes `stageSusceptible` but does not return it or `susceptibleStages`; `scout_field` (`field-work.ts:970-1070`) and `pestPressure` (`observe-alerts.ts:4600-4650`) omit them too.
- **Why it matters**: the agent cannot tell why a pressure read stops being actionable after grain_fill; the drop looks like an unexplained zero.
- **Fix**: include `susceptibleStages`, `stageSusceptible` and `stageWindowOpen` in the epidemiology and field `pestPressure` payloads.
- **Positive regression**: a flowering scout returns `stageSusceptible: true` plus the stage list; a mature scout returns `false`.
- **Negative regression**: a payload-snapshot test must fail if the fields are removed.

### GLS-10 — Low — gray leaf spot is omitted from the advisory degree-day band list

- **Where**: `src/farmbench/engine/observe-views.ts:4588-4620` iterates `['corn_rootworm', 'fusarium_head_blight']` only.
- **Why it matters**: the advertised advisory band does not include the corn disease the agent is tracking; the gap is cosmetic but a hidden-state signal.
- **Fix**: drive the list from `PEST_PROFILES` filtered by crop and non-provisional (or add `gray_leaf_spot`).
- **Positive regression**: a corn field publishes three advisory bands including `gray_leaf_spot-degree-day-band`.
- **Negative regression**: a soybean field publishes only soybean profiles.

### GLS-11 — Low — per-zone resistance is written but never read; `pestDailyGrowth` has no caller

- **Where**: `src/farmbench/engine/spatial-nutrients-spray-health.ts:872-893` writes `zone.resistanceByMoa`; no consumer reads it. `pestDailyGrowth` (`pests.ts:1186`) has no production caller (`scripts/unused-exports-baseline.json:125`).
- **Why it matters**: the zone record outlives its purpose and can mislead a reader; the field-level `fieldMoaResistance` is the only live resistance path, so this is localized helper drift.
- **Fix**: either feed `zone.resistanceByMoa` into the zoned spray gate/settlement or delete the write; keep `pestDailyGrowth` documented advisory-only or wire it.
- **Positive regression**: a zoned repeated same-mode spray changes the zone's reported resistance and the gate.
- **Negative regression**: a fresh field's `resistanceByMoa` remains absent/zero.

### GLS-12 — Low — threshold efficacy (0.65) differs from the live treatment cut (0.70)

- **Where**: `pestTreatmentDecision` uses `profile.treatmentEfficacy` (0.65) to compute the threshold (`pests.ts:1122-1144`); `cropWeatherStress` uses a fixed `0.3` multiplier (`crop-zones.ts:2098`), i.e. a 70% pressure cut for 21 days, with no efficacy from `pestLossBand`.
- **Why it matters**: the published threshold (0.253 for corn) is ~7% above the live break-even (≈0.235). Minor advice error, not a state defect.
- **Fix**: derive the live pressure reduction from `profile.treatmentEfficacy` (or apply the profile efficacy in `pestLossBand` consistently) so advice and settlement share one authority.
- **Positive regression**: at the computed threshold, realised yield delta × crop value equals treatment cost for an arbitrary pressure/crop value.
- **Negative regression**: changing only one side must fail a parity test.

## No-open-finding notes

- `pestDegreeDayPressure`, `pestDailyGrowth` and `projectResistanceTrajectory` are correctly classified advisory-only; counting their outputs as settlement would be wrong.
- `pestLossBand`/`pestSettlementEconomics` are live at harvest; counting them as advisory-only is also wrong (the prompt's "all advisory" premise is stale).
- `economicThresholdPressure` is live both in the treatment decision and as the vertebrate floor.

## Implementation status (2027-01-02)

Re-checked every finding against the current shared tree, then implemented and verified the fixes below. Regression coverage lives in `tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts` (20 tests, all passing).

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| GLS-01 | High | Implemented and verified | `src/farmbench/engine/pests.ts#persistedProfileIdForGuild`; `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/crop-zone-commit.ts`; `src/farmbench/engine/observe-views.ts#harvestExplainView` | `pests-gray-leaf-spot.test.ts`: a waterhemp `settledPestProfileId` with `infectionPressure = 0.6` settles `gray_leaf_spot` with `valueFactor = 1 - 0.6*0.18` and 3,000¢/acre; zero disease pressure books no pest economics; `persistedProfileIdForGuild` rejects the mismatched guild |
| GLS-02 | High | Implemented and verified (shared-tree fix confirmed) | `src/farmbench/engine/agronomy.ts` zoned branch (`cropWeatherStressForStand` -> `zoneStandTelemetry` -> `advanceZoneTick`); `src/farmbench/engine/crop-zone-commit.ts` disease block | `pests-gray-leaf-spot.test.ts`: whole-field `cropWeatherStress` and `cropWeatherStressForStand` on the same corn stand/weather return equal `infectionPressure`; the zoned branch in `agronomy.ts:2705-3029` writes `infectionPressure`/`leafWetnessHours` onto each zone stand |
| GLS-03 | High | Implemented and verified (guild-mismatch defect fixed; pressure-only walk contract retained by design) | `src/farmbench/tools/registry/field-work.ts#scout_field` (already merges `stand.infectionPressure` and selects the disease profile); `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` guild matching | `pests-gray-leaf-spot.test.ts`: a wet flowering corn scout returns `epidemiologyByGuild.disease.profileId === 'gray_leaf_spot'` with `treat:true` and writes a `focus:'pest'` walk record; a paid `scout_field_visit` writes `profileId:'gray_leaf_spot'` and `sprayThresholdBlock(..., 'fungicide-generic')` returns null. The free walk remains pressure-only per `lat.md/crops.md` and `tests/unit/information-roi-fixes.test.ts` |
| GLS-04 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#pestObservationAlerts` (per-guild pressure, live `stand.infectionPressure` merged into disease, loops every susceptible profile) | `pests-gray-leaf-spot.test.ts`: vegetative and flowering corn with `infectionPressure = 0.4` emits `pest:threshold:F-001:gray_leaf_spot`; an insect-only read emits corn_rootworm and no gray_leaf_spot |
| GLS-05 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (accumulated GDD was already in tree; now emits one alert per guild above its own action threshold so a high weed forecast cannot shadow the disease) | `pests-gray-leaf-spot.test.ts`: a warm wet next-day forecast with accumulated GDD emits `pest:forecast:F-001:gray_leaf_spot` with `enablingTool:'scout_field'`; an early cold stand emits none |
| GLS-06 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/work-orders.ts` (`spray_field` `efficacyFactor`/`washoffFactor`); `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` / `stampSprayCompletion`; `src/farmbench/engine/crop-zones.ts#recentSprayControlEfficacy` / `cropWeatherStressForStand` | `pests-gray-leaf-spot.test.ts`: a washed pass (`efficacyFactor 0.5`) leaves a higher infection pressure than a dry pass (`1.0`); a spray completed on a rainy day is stamped with `efficacyFactor < 1` |
| GLS-07 | Medium | Implemented and verified | `src/farmbench/engine/crop-zones.ts#INFECTION_PRESSURE_DAILY_DECAY` and the bounded accumulator in `cropWeatherStressForStand`; the daily telemetry write in `agronomy.ts` now publishes the decayed value; `tests/unit/engine/humidity-leaf-wetness-disease.test.ts` F1 updated from clear-to-zero to decay | `pests-gray-leaf-spot.test.ts`: consecutive wet days raise the pressure monotonically; a dry day decays it by the published factor; identical weather reproduces the same reading |
| GLS-08 | Medium | Implemented and verified; beneficial-profile gap documented as insect-only scope | `src/farmbench/tools/registry/field-work.ts#scout_field` and `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` now pass `cropRelevantBeneficialSuppression(..., pressuredGuildIds)`; removed the advisory `beneficialFieldFactor` use from the quality read | `pests-gray-leaf-spot.test.ts`: a corn_rootworm-targeting lacewing release lowers the scout quality read through the same crop-aware suppressed guild set settlement uses. No beneficial profile targets gray leaf spot; `pestObservationAlerts` only advertises `release_beneficials` when a compatible profile exists |
| GLS-09 | Low | Implemented and verified (shared-tree fix confirmed) | `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (`susceptibleStages`, `stageSusceptible`, `stageWindowOpen`); `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | `pests-gray-leaf-spot.test.ts`: the flowering scout and field projection both expose `stageSusceptible:true` and `susceptibleStages` including `flowering` |
| GLS-10 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#harvestExplainView` advisory band loop now iterates every non-provisional profile whose `cropIds` includes the crop and passes `leafWetnessHours` | `pests-gray-leaf-spot.test.ts`: a mature corn harvest explain publishes `gray_leaf_spot-degree-day-band` |
| GLS-11 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` now reads `field.zoneSpray[*].resistanceByMoa` for a zone-scoped pass and refuses at the same-mode limit | `pests-gray-leaf-spot.test.ts`: a zone at `resistanceByMoa.fungicide = 0.95` returns `RESISTANCE_LIMIT` with `zoneId:'Z-01'` |
| GLS-12 | Low | Implemented and verified | `src/farmbench/engine/pests.ts#pestTreatmentDecision` now prices disease guilds with the linear settlement band (`economicThresholdPressure` + `pressure * maxYieldLossPct * treatmentEfficacy`), while insect/weed guilds keep the quality-channel model | `pests-gray-leaf-spot.test.ts`: for catalog corn (101,200¢/acre) the threshold is 0.253, preventable loss at the threshold equals 3,000¢, and treatment switches on just above it |

### Intentional behaviour changes

- Infection pressure is now a bounded daily accumulator (`0.8 * prior + daily`) rather than a same-day reading; it can remain positive for several dry days after an outbreak.
- A completed spray stamps its application `efficacyFactor`/`washoffFactor`; the disease-pressure control multiplier is now derived from that dose instead of a fixed 0.3.
- Disease treatment thresholds now use the linear harvest-band authority (`cost / (cropValue * maxYieldLossPct * efficacy)`) rather than the live quality-exponent model; insects/weeds keep the quality-exponent threshold.
- Forecast and threshold alerts can emit more than one dashed guild alert per field (one per qualifying profile).

### Reference/golden comparability note

The infection-pressure accumulator and the stamped spray efficacy change seeded in-season disease pressure, so any committed 365-day reference-year/API-manifest artifact that records `infectionPressure` or disease yields can shift. Those artifacts were not regenerated here (`golden:update` / `reference:year` / `api:manifest` are outside this task's scope); the change is deterministic for a fixed seed.
