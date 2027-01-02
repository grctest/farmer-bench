# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/pest-01-corn-rootworm.md`. Evidence class: `source-verified` only. No runtime probe was run.

Resolved-and-not-re-reported (per post-remediation notes and re-checked in source): `pestAdvisoryPressure`/`pestSettledValueFactor` are named authorities with live callers; `pestCropValueCentsPerAcre` supplies the alert crop value and is reused at `crop-completion-harvest.ts:1481`; the profile loss factor reaches lot value through `pestSettledValueFactor`. The degree-day helper remains advisory-only.

## Findings (ranked)

### F-01 — Medium — zoned and whole-field pest pressure use different inputs
- **Where**: `src/farmbench/engine/agronomy.ts#advanceFieldCrop` — whole field passes `{ degreeDays: field.cropStand.gddAccrued }` to `fieldPestQuality` (`agronomy.ts:1789`), while the zone path passes `{ weather: pestWeatherInputFor(localWeather) }` and no `degreeDays` (`agronomy.ts:2286`). `fieldPestQuality` forwards `pressureOptions` to `pestPressureComponents` (`agronomy.ts:1116`).
- **Why it matters**: `pestPressureComponents` only applies `pestDegreeDayShare(profile, degreeDays)` when the `degreeDays` option is present (`agronomy.ts:1020-1028`). So the 550-DD band gates whole-field rootworm pressure but not zoned pressure; and zones additionally multiply by the seeded weather growth factor that the whole-field call omits. Zones and field can disagree on the same stand.
- **Fix**: pass `{ degreeDays: zoneStand.gddAccrued, weather: pestWeatherInputFor(localWeather) }` in the zoned `fieldPestQuality` call, and pass both options in the whole-field call (`agronomy.ts:1789`).
- **Positive regression**: a zoned corn stand and its whole-field stand at the same `gddAccrued`/stage/weather produce equal `pestQuality` and equal `cumulativeQuality` deltas.
- **Negative regression**: a test with only one option set must fail (assert the two paths differ if the fix is reverted).

### F-02 — Medium — corn rootworm harvest value factor is driven by leaf-wetness disease pressure
- **Where**: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (`1259-1284`, `1432-1465`, `1474-1484`) and `src/farmbench/engine/crop-zone-commit.ts` (`625-680`). `pestValueFactor` is only computed when `settlementProfile.kind !== 'disease' && diseasePressure > 0`, and it passes `diseasePressure = stand.infectionPressure`.
- **Why it matters**: `corn_rootworm` is an insect whose live pressure is `pestQuality`/`cumulativeQuality`, not `infectionPressure`. In a dry season the persisted `settledPestProfileId` is ignored at harvest, `pestEconomics` is undefined, and the lot value factor is 1; in a wet season the rootworm value loss is priced off an unrelated disease number. This is inconsistent with the post-remediation claim that the profile loss factor reaches the lot grade.
- **Fix**: persist the settled profile's own pressure on `field.cropQuality` (e.g. `settledPestPressure`) when `settledPestProfileId` is written at Night (`agronomy.ts:2105-2112`), and use that pressure for the non-disease `pestSettledValueFactor` in both harvest paths (fall back to `infectionPressure` only for disease profiles).
- **Positive regression**: a dry-season corn stand with high `cropQuality.pestQuality` (rootworm, no `infectionPressure`) produces `pestEconomics.profileId === 'corn_rootworm'` and a `valueFactor < 1`.
- **Negative regression**: a disease profile (`gray_leaf_spot`) still settles off `infectionPressure`; a field with no pest pressure produces `pestValueFactor === 1`.

### F-03 — Medium — advisory economic threshold does not match the realised live yield loss
- **Where**: `src/farmbench/engine/pests.ts#pestTreatmentDecision` (`1097-1144`) and `#pestLossBand` (`1256-1306`) assume `preventableLossPct = pressure × maxYieldLossPct × efficacy` (0.25 × 0.75). The live yield channel is `fieldPestQuality` (`agronomy.ts:1047-1135`) → `pestQuality = 1 - pressure` → `cumulativeQuality` with `CROP_STRESS_WEIGHTS.corn` pest weight 0.15 (`phenology.ts:928`) → `biologicalYield = potential × cumulativeQuality` (`yield.ts:29-34`); a sprayed stand resets quality to `floor + (ceiling − floor) × sprayEfficacy` with `floor = 1 - maxYieldLossPct` (`agronomy.ts:1099-1113`).
- **Why it matters**: for corn at 101,200¢/acre the published threshold is 0.137, but the realised break-even is ~0.21 (static arithmetic in stage-11). Advice can recommend a spray that does not pay in the live engine, and the profile's 0.75 `treatmentEfficacy` is not applied to the live quality reset.
- **Fix**: choose one loss authority. Either derive `pestTreatmentDecision` from the same quality exponent/floor model used by `fieldPestQuality`, or apply `pestLossBand`'s `untreatedLossPct` in the live quality. Also apply the profile `treatmentEfficacy` to the live reset so the treated remainder matches settlement.
- **Positive regression**: at the computed threshold, realised yield delta × crop value equals treatment cost (within rounding); below it spraying does not pay.
- **Negative regression**: a unit test asserting the threshold matches the live quality channel for an arbitrary pressure/value must fail if only one model changes.

### F-04 — Medium — next-day pest forecast alert cannot fire at the current degree-day scale
- **Where**: `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (`2445-2515`): `degreeDays = max(0, min(upperTempC, meanC) - baseTempC)` (one day's value) is passed to `pestDegreeDayPressure`, which divides by the season `degreeDayThreshold` (550 for rootworm) via `pestDegreeDayShare`. Pressure is then ≤ 0.02 against a 0.2 action threshold, so the `best.pressure <= best.threshold` guard always continues.
- **Why it matters**: the weather-driven early-warning alert is effectively dead; an agent relying on the observation alert stream is only warned after scouting.
- **Fix**: pass accumulated + forecast degree-days (`stand.gddAccrued + forecastDegreeDays`) to `pestDegreeDayPressure` (or compare a day-scaled pressure against a day-scaled threshold).
- **Positive regression**: a corn field late-season with high GDD and a warm forecast emits `pest:forecast:<field>:corn_rootworm` with `enablingTool: scout_field`.
- **Negative regression**: a cold/early field emits no forecast alert.

### F-05 — Low — insect pressure growth ignores the seed/field hash
- **Where**: `src/farmbench/engine/agronomy.ts#pestPressureComponents` (`941-1013`): `hash` is computed from `${seed}:${fieldId}:${cropId}` but only used in `untreatedWeedGrowth`; `insectGrowth` depends only on `day` and `daysPlanted`. The live whole-field call passes no `weather`, so the seeded weather factor is only used for profile selection (`agronomy.ts:1688`).
- **Why it matters**: two fields with the same crop and planting day get identical rootworm pressure unless `gddAccrued` differs; the seeded pressure model is only partly seed-addressed.
- **Fix**: add the per-field/per-seed hash (or a `uniform` draw on the `agronomy` stream) to `untreatedInsectGrowth`, and pass `weather` in the live `fieldPestQuality` call as well (see F-01).
- **Positive regression**: two `(seed, fieldId)` pairs produce different `insects` pressure for the same day/crop/stage.
- **Negative regression**: identical `(seed, fieldId)` replays are byte-identical.

### F-06 — Low — stage window is not exposed to the agent
- **Where**: `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (`275-289`) and the `scout_field` payload (`field-work.ts:970-1060`) omit `profile.susceptibleStages` and whether the current stage is susceptible (`pestTreatmentDecision` receives `stageSusceptible` but does not echo it).
- **Why it matters**: the agent cannot see why a pressure read is or is not actionable for the current stage; stage-gated zeroing appears as a sudden pressure drop.
- **Fix**: include `susceptibleStages`, `stageSusceptible`, and `stageWindowOpen` in the epidemiology/pestPressure observation payloads.
- **Positive regression**: a vegetative corn scout returns `stageSusceptible: true` and the stage list; a flowering scout returns `stageSusceptible: false`.
- **Negative regression**: payload missing the keys fails a schema snapshot test.

### Documentation drift (Low, tied to F-01)
- `lat.md/precision-agronomy.md` (Pest pressure) says only `pestDegreeDayPressure` and `pestDailyGrowth` stay advisory, without noting that `pestDegreeDayShare` is used live by the whole-field path through the `degreeDays` option, and that the zoned path omits it. Update the doc when F-01 is fixed.

## No-open-finding notes

- `pestDailyGrowth` has zero production callers (`scripts/unused-exports-baseline.json:125`) and is documented advisory-only — this is a documented helper, not a defect in this prompt's scope.
- `projectResistanceTrajectory` is advisory-only and surfaced through `get_spray_stop_status` — correct.
- `weedToolDecision` / `WEED_TOOL_ECONOMICS` concern weed tool pricing, outside the rootworm entity scope.

---

## Implementation status (2027-01-02)

All six findings and the documentation drift were implemented against the current tree (which had moved since the audit; line numbers below are the current ones).

### F-01 — Medium — zoned and whole-field pest pressure use different inputs — **Implemented and verified**
- **Files/symbols**: `src/farmbench/engine/agronomy.ts` — new exported `pestQualityOptionsFor(degreeDays, weather)` used by both the whole-field `fieldPestQuality` call and the zoned `fieldPestQuality` call, and by the new `settledPestPressure` read. Both paths now pass `{ degreeDays, weather }`.
- **Tests**: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` → `F-01 zoned/whole-field pressure parity` (3 tests): the shared option builder carries both inputs; dropping either option changes the rootworm read for the same stand; `fieldPestQuality` with the shared options matches the explicit both-option call.
- **Behaviour change**: both whole-field and zoned rootworm pressure now apply the 550-DD share and the seeded daily weather growth; the two paths agree.

### F-02 — Medium — corn rootworm harvest value factor is driven by leaf-wetness disease pressure — **Implemented and verified**
- **Files/symbols**:
  - `src/farmbench/engine/crop-completion.ts` — `FieldCropQualityState` augmentation adds `settledPestPressure?: number`.
  - `src/farmbench/engine/agronomy.ts` — computes the settled guild's degree-day-shared pressure and stamps `cropQuality.settledPestPressure` beside `settledPestProfileId` at Night.
  - `src/farmbench/engine/crop-completion-harvest.ts` and `src/farmbench/engine/crop-zone-commit.ts` — `pestValueFactor` and `pestEconomics` read `settledPestPressure` for non-disease profiles and keep `diseasePressure` only for disease profiles.
- **Tests**: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` → `F-02 harvest prices the settled insect pressure, not the disease channel` (a dry-season rootworm stand books `profileId === 'corn_rootworm'` and a value haircut; an unpressured stand books no economics) and `F-02b the Night tick stamps the settled profile pressure`.
- **Intentional behaviour change**: a dry-season insect/weed stand with no leaf-wetness disease pressure now prices the lot off its own pressure; disease profiles keep the infection-pressure channel (`tests/unit/engine/finaleng-pest-economics.test.ts` still passes).

### F-03 — Medium — advisory economic threshold does not match the realised live yield loss — **Implemented and verified**
- **Files/symbols**:
  - `src/farmbench/engine/pests.ts` — new `pestStressSensitivity`, `pestUntreatedQuality`, `pestTreatedQuality`, `pestProtectedYieldShare`, `pestEconomicThresholdPressure` (live `pestQuality` exponent/floor channel). `pestTreatmentDecision` now uses that model for insect and weed guilds and receives a `cropId` from every caller (`pests.ts#pestObservationAlerts`, `observe-alerts.ts#fieldDecisionProjection`, `observe-views.ts#fieldRiskProjection`, `quotes.ts` crop-protection rows, `field-work-advisory.ts#pestEpidemiologyAdvice`).
  - `src/farmbench/engine/agronomy.ts#fieldPestQuality` — the sprayed reset now multiplies the profile's `treatmentEfficacy` (rootworm reset quality is 0.9375).
- **Tests**: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` → `F-03 threshold matches the live quality channel` (break-even protects exactly the treatment cost through the realised quality channel; treats only above it; live reset is 0.9375). Stale tests updated: `tests/unit/engine/p1-wildlife-pressure.test.ts` (now asserts the live-channel threshold and its divergence from the linear helper), `tests/unit/backlog-r8-agent1.test.ts` (threshold now sits above the 0.2 action threshold for corn rootworm).
- **Intentional behaviour change**: for corn rootworm at 101,200¢/acre the break-even is ≈0.213 (was ≈0.137). Disease guilds keep the linear disease-band threshold owned by the gray-leaf-spot fix (`economicThresholdPressure`), so `GLS-12` still passes.

### F-04 — Medium — next-day pest forecast alert cannot fire at the current degree-day scale — **Implemented and verified**
- **Finding state**: `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` already accumulates `stand.gddAccrued + dailyDegreeDays` in the current tree, so the alert fires.
- **Extra fix in scope**: `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` still priced the scout `forecast` block from one day's degree-days; it now adds the stand's accumulated GDD.
- **Tests**: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` → `F-04 next-day rootworm forecast alert` (a late-season warm stand emits `pest:forecast:<field>:corn_rootworm` with `enablingTool: scout_field`; an early-season stand emits none).

### F-05 — Low — insect pressure growth ignores the seed/field hash — **Implemented and verified**
- **Files/symbols**: `src/farmbench/engine/agronomy.ts#pestPressureComponents` — `untreatedInsectGrowth` now carries a per-`seed:fieldId:cropId` hash jitter; the live whole-field read also receives weather via F-01.
- **Tests**: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` → `F-05 insect growth is seed/field hashed` (different seed/field diverge; an identical pair replays exactly).

### F-06 — Low — stage window is not exposed to the agent — **Implemented and verified**
- **Files/symbols**: `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` returns `susceptibleStages`, `stageSusceptible`, `stageWindowOpen`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` publishes the same three keys on the observation `pestPressure` block.
- **Tests**: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` → `F-06 stage window is published` (epidemiology vegetative vs flowering; observation `pestPressure` block).

### Documentation drift (F-01) — **Implemented**
- `lat.md/precision-agronomy.md` (`Pest pressure`) now records that `pestDegreeDayShare` is applied live through `pestQualityOptionsFor` on both field and zone reads, that `pestTreatmentDecision` prices the break-even from the live `pestProtectedYieldShare` channel, and that harvest prices a non-disease profile from `settledPestPressure`. `lat check` passes.

### Shared-tree note
- While fixing F-06, an unrelated undefined identifier in the concurrently edited `field-work-advisory.ts` (`advisoryDailyGrowth` referenced `susceptibleStage` instead of the in-scope `stageSusceptible`) was corrected so the module loads.
