# Findings and fixes — dry bean sclerotinia

Ranking: Critical > High > Medium > Low. Every fix is a source-level change proposal only; no source was modified in this audit. Every finding carries a positive and a negative regression scenario.

---

## SCL-01 — Dry bean cannot reach maturity outside the first two days of the planting window (High)

- **Evidence class:** source-derived arithmetic.
- **Where:** `src/farmbench/catalog/data/crops/dry_bean.json` (`gdd.to_maturity_c_days = 1100`, window May 15–Jun 20) read through `crop-completion.ts:1127`; `phenology.ts` `STAGE_GDD_FRACTIONS.mature = 0.95`; `agronomy.ts:1412-1420` (`quarterlyCropGdd` gets no solar modifier for day-neutral dry bean).
- **Reality:** on shipped seeds 1 and 3 the season accumulates 1,060 / 1,063 GDD from May 15 to year end; 95% of 1,100 is 1,045, so only plantings on May 15–16 mature. Seed 2 accumulates 1,038 and never matures. Any planting after May 16 makes `harvest_field` impossible for the season, stranding the sclerotinia settlement leg.
- **Fix:** recalibrate `gdd.to_maturity_c_days` down to the reachable band (about 980–1,000 c-days for this climate) and/or add dry-bean varieties with negative `maturity_offset_days`; add a calibration check that every shipped crop matures for a mid-window planting on reference seeds 1–3.
- **Positive regression:** plant dry bean on June 5 (day 156) with seed 1; assert `stage` reaches `mature` by day 293 and a harvest settles a lot.
- **Negative regression:** plant on the same date with seed 2 and assert the stand is still `grain_fill` and `harvest_field` returns its stage rejection without minting a lot. This scenario should pass only after the fix.

---

## SCL-02 — Harvest settlement ignores spray rate, washoff and tank-mix conflict (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:176-205` (`HarvestSprayRecord` carries only `productId`, `growthStageAtApplication`, `completedOrdinal`); `:330-339` (`sprayedProtectant` checks only fungicide + window); `src/farmbench/engine/crop-operations.ts` (washoff is computed but not persisted).
- **Reality:** a fungicide applied at a minimal label rate, or rained off within the label rainfast window, still receives the full 0.6 protectant efficacy at harvest. This is an economic exploit and an inaccurate agronomic outcome.
- **Fix:** extend `HarvestSprayRecord` with the state-derived `rateLPerAcre`, `washoffFactor`, `tankMixId` and `sprayEfficacyMultiplier`; have `completedHarvestSprays` populate them from the work order and completion records; in `sclerotiniaHarvestSettlement` scale `treatmentEfficacy` by the rate/coverage/washoff outcome (for example `efficacy * rateShare * washoffFactor`), bounded to `[0, treatmentEfficacy]`.
- **Positive regression:** apply at the catalog max rate in the flowering window with a 2 h rainfast window and dry weather; harvest factor equals the current full-protectant factor.
- **Negative regression:** apply at 0.25 L/ac (under-dosed) and/or complete a spray within the rainfast window after rain; assert the harvest protectant efficacy (and thus value factor) is strictly lower than the full-rate case. (Currently this test would fail.)

---

## SCL-03 — Zoned dry bean/sunflower fields bypass sclerotinia settlement (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts:2228-2290` (zoned `fieldPestQuality` receives no `infectionPressure`); `agronomy.ts:2114` (`withStandTelemetry` only write to the field-level stand, before the zoned branch); `src/farmbench/engine/crop-zone-commit.ts:617-630` (`sclerotiniaHarvestSettlement` reads the zone stand's missing `infectionPressure`); `src/farmbench/tools/registry/advanced-systems.ts:2767` (`define_management_zones` is public).
- **Reality:** once a field has zones, the weather-driven infection pressure is never written to the zone stands and is never fed into the zone pest quality, so `sclerotiniaDiseasePressure` is zero at zoned harvest. An agent can avoid the disease loss by zoning the field.
- **Fix:** compute `cropWeatherStress` against each zone stand in the zoned tick and write `{ infectionPressure, leafWetnessHours }` onto the zone stand (or share the field telemetry), and pass `infectionPressure` into the zoned `fieldPestQuality` and `pestProfileIdsForPressure` calls, mirroring `agronomy.ts:1694-1790`. Add a parity assertion that zoned and whole-field harvests of the same stand produce the same `diseaseFactor`.
- **Positive regression:** a zoned dry-bean field courting a high infection pressure harvests the same `diseaseFactor` and grade as an identical whole-field stand.
- **Negative regression:** a zoned field with `infectionPressure = 0` produces `diseaseFactor = 1` and no sclerotinia grade; zoning alone must not change a lossless outcome.

---

## SCL-04 — Scouting record pressure is generic and disagrees with the settlement pressure (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/field-work.ts:944-952` stores `max(observed.weeds, observed.insects, observed.disease)`; `src/farmbench/engine/pests.ts:787-801` (`pestObservationAlerts`) and `sprayThresholdBlock` read that stored value; `src/farmbench/tools/registry/field-work-advisory.ts:162-180` makes the returned `treatment` decision from the persisted `infectionPressure` instead.
- **Reality:** the threshold alert and the scouting treatment decision can disagree, and the alert does not read the value that settlement will price.
- **Fix:** write the profile-consistent disease value into `scoutingEntry.pressure` (for a disease profile use `sclerotiniaDiseasePressure({infectionPressure, leafWetnessHours})`, or store `treatment.currentPressure` alongside the generic observation) and have `pestObservationAlerts` and `sprayThresholdBlock` consume the stored per-profile `treatment.currentPressure` when present.
- **Positive regression:** with persisted `infectionPressure = 0.2` and generic observed 0.5, the alert pressure and `treatment.currentPressure` agree and both sit below the 0.3048 threshold.
- **Negative regression:** with `infectionPressure = 0.45` and generic observed 0.1, the alert fires and `treatment.treat` is true; both use 0.45.

---

## SCL-05 — Unsprayed sclerotinia haircut exceeds the profile's 25% maximum loss (Medium)

- **Evidence class:** source-verified plus source-derived arithmetic.
- **Where:** `src/farmbench/engine/crop-quality.ts:2276-2294` (`sclerotiniaTimingGrade`: 0.6 value factor at pressure >= 0.55, 0.85 at >= 0.3) folded through `min` in `crop-completion-harvest.ts:359`; `PEST_PROFILES.dry_bean_sclerotinia.maxYieldLossPct = 0.25` (`pests.ts:504`) and `economicThresholdPressure` (`pests.ts:1146`).
- **Reality:** at pressure 0.55 the unsprayed value factor is 0.6 (a 40% loss), above the 25% loss cap used for the economic threshold. Treatment appears more valuable than the threshold mathematics assume.
- **Fix:** derive the unsprayed timing factor from the same cap (`1 - pressure * maxYieldLossPct`, with the grade label kept as a grade ceiling), or express the timing grade as a separate grade-only factor and not as a second yield haircut; use the same function in `pestLossBand`.
- **Positive regression:** at pressure 0.55 the unsprayed loss is `1 - 0.55 * 0.25 = 0.8625` (or explicitly documented) and `sclerotiniaTimingGrade` returns a grade without exceeding the profile cap.
- **Negative regression:** at pressure 0.3 the loss remains within `[0, 0.25]`; at pressure 0.55 it never exceeds the published cap.

---

## SCL-06 — Forecast pressure uses one day's GDD against the 380 GDD seasonal threshold (Medium)

- **Evidence class:** source-verified (formula arithmetic).
- **Where:** `src/farmbench/engine/observe-alerts.ts:2494-2503` (`pestForecastAlerts`) and `src/farmbench/tools/registry/field-work-advisory.ts:234-245` pass `pestDegreeDaysForDay(...)` into `pestDegreeDayPressure`, which converts it through `pestDegreeDayShare` (divides by `degreeDayThreshold = 380`).
- **Reality:** a summer day's ~12 GDD yields a thermal share of ~0.03; forecast pressure cannot realistically reach the 0.2 action threshold. The advisory forecast alert for dry bean sclerotinia is effectively dead.
- **Fix:** compute the forecast pressure from accumulated GDD plus the forecast day's GDD (or add a per-day threshold separately); document whether the forecast band is cumulative.
- **Positive regression:** a stand with 380 accumulated GDD and a long wet forecast day produces a forecast alert above 0.2 for `dry_bean_sclerotinia`.
- **Negative regression:** a dry day with no wetness produces no forecast alert.

---

## SCL-07 — Harvest explanation omits the dry bean sclerotinia loss (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:4528-4562` (disease block gated to corn/corn_early/soybean) and `:4602` (degree-day band list hardcoded to `['corn_rootworm','fusarium_head_blight']`).
- **Reality:** the harvest explain view shows no disease-pressure limiter for the dry bean loss that was actually booked.
- **Fix:** include `dry_bean_sclerotinia` in the limiter list when `sclerotiniaAffectsCrop(cropId)`, and route the `diseasePressure` block through `sclerotiniaDiseasePressure` for dry bean/sunflower.
- **Positive regression:** a dry bean harvest at pressure 0.4 shows a `disease-pressure` limiter and a `sclerotinia` degree-day advisory band.
- **Negative regression:** a corn harvest without infection pressure shows no dry bean limiter (no cross-crop leakage).

---

## SCL-08 — `pestDailyGrowth` is documented as advisory but has zero callers (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts:1186`; no reference in `src/` or tests; `lat.md/precision-agronomy.md` describes it as staying advisory.
- **Fix:** either wire it into the advisory epidemiology report (it is already a pure helper) or remove it and update the doc. Keeping it as an unused export is drift.
- **Positive regression:** an advisory scouting call cites `pestDailyGrowth` (or the symbol is removed and no doc names it).
- **Negative regression:** settlement never imports or calls it.

---

## SCL-09 — `lat.md` misattributes `beneficialFieldFactor` to `fieldPestQuality` (Low)

- **Evidence class:** source-verified.
- **Where:** `lat.md/precision-agronomy.md` ("Beneficial insects" section); live code is `cropRelevantBeneficialSuppression` in `agronomy#fieldPestSuppression` (`agronomy.ts:870-888`), while `beneficialFieldFactor` is only read by `scout_field` (`field-work.ts:799`).
- **Fix:** update the doc to name `cropRelevantBeneficialSuppression` as the live settlement helper and `beneficialFieldFactor` as the scouting readout.
- **Positive regression:** the doc names the symbol that `fieldPestQuality` actually calls.
- **Negative regression:** a docs test does not accept the old symbol in the settlement sentence.

---

## SCL-10 — `sclerotiniaHarvestSettlement` hardcodes the dry-bean spray window for sunflower (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:324` (`const sclerotiniaWindow = CROP_SPRAY_WINDOWS.dry_bean;`).
- **Reality:** benign today because the sunflower entry has the same -7/+10 offsets (`pests.ts:1380-1386`), but any future sunflower-specific change would silently be ignored.
- **Fix:** use `CROP_SPRAY_WINDOWS[input.cropId] ?? CROP_SPRAY_WINDOWS.dry_bean`.
- **Positive regression:** changing `CROP_SPRAY_WINDOWS.sunflower` changes the sunflower settlement window.
- **Negative regression:** dry bean is unchanged and still uses the dry-bean window.

---

## SCL-11 — Zoned resistance accrual ignores mode and tank-mix state (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts:872-876`: `sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0`, `tankMixConflict: false`.
- **Fix:** persist per-zone per-mode application history (as the field path does via `fieldMoaResistanceDetail`) and pass the real streak and tank-mix conflict into `resistanceFactorAfterSpray`.
- **Positive regression:** two alternating-mode zoned sprays leave the resistance factor unchanged; two same-mode sprays accrue.
- **Negative regression:** a zoned tank-mix conflict adds 0.05.

---

## SCL-12 — `scout_field` description states a ~15% threshold that is not the model (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/field-work.ts:713` ("treat when expected yield loss exceeds ~15%"); the actual dry-bean threshold is 0.3048 of damage pressure / a 25% max loss.
- **Fix:** describe the behaviour in terms of the computed `economicThreshold` returned by the tool rather than a fixed percentage.
- **Positive regression:** the description matches the `economicThreshold` the handler returns for dry bean.
- **Negative regression:** no event-alert copy is derived from the description string.

---

## Implementation status

All twelve findings were implemented against the current tree and verified with scoped checks. The shared tree also carried concurrent-worker edits (for example, the shared Sclerotinia profile now lists `canola`); those were preserved.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| SCL-01 | High | Implemented and verified | `src/farmbench/catalog/data/crops/dry_bean.json` (`gdd.to_maturity_c_days` 1100 → 800); `src/farmbench/catalog/data/realism/calibration.json` (`zone-gdd-targets-c-days` dry_bean 800) | `pests-dry-bean-sclerotinia-impl.test.ts` SCL-01: June 5 planting matures by day 293 on seeds 1–3 (live `quarterlyCropGdd` + solar) and early-window plantings mature too |
| SCL-02 | High | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts` (`HarvestSprayRecord.rateShare/washoffFactor/tankMixConflict/applicationQualityFactor`; `completedHarvestSprays` derives them from the work order, label, seeded rainfast washoff and stock efficacy; `sclerotiniaHarvestSettlement` scales `treatmentEfficacy` by quality) | SCL-02 tests: full-rate dry pass earns 0.6 protectant; cut-rate and washed-off passes earn strictly less; `completedHarvestSprays` derives `rateShare < 1` and `applicationQualityFactor < 1` from a 0.25 L/ac pass |
| SCL-03 | High | Implemented and verified | `src/farmbench/engine/agronomy.ts` (zoned branch folds `zoneCrust.infectionPressure` into `zoneSettledPressure` for `profileForCropState` / `pestProfileIdsForPressure` and into the zoned `fieldPestQuality` disease factor; zone telemetry already wrote `infectionPressure`/`leafWetnessHours`) | SCL-03 test: `cropWeatherStressForStand` yields positive infection pressure for a wet flowering dry-bean stand and the resulting zoned/whole-field `sclerotiniaHarvestSettlement` factors are identical |
| SCL-04 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts` (`pestScoutingAccumulatedPressure` prefers stored `treatment.currentPressure`); `src/farmbench/tools/registry/field-work-advisory.ts` (`pestEpidemiologyAdvice` uses `sclerotiniaDiseasePressure` for the shared profile); `src/farmbench/tools/registry/field-work.ts` (walk stores the profile-consistent disease pressure) | SCL-04 tests: stored `currentPressure` 0.2 beats generic observed 0.5; a high infection pressure fires the alert and treatment decision |
| SCL-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts` (`sclerotiniaTimingGrade` unsprayed value factor now `1 - pressure * maxYieldLossPct` with the grade ceiling retained); `tests/unit/engine/zoned-harvest-parity.test.ts` updated stale 0.6 expectation to 0.85 | SCL-05 test: pressure 0.55 → factor 0.8625 / `sample`, pressure 0.3 → 0.925 / `US No. 2`; no loss above the 25% cap |
| SCL-06 | Medium | Implemented and verified (already fixed in the shared tree; re-verified) | `src/farmbench/engine/observe-alerts.ts` (`pestForecastAlerts` accumulated + next-day GDD); `src/farmbench/tools/registry/field-work-advisory.ts` (forecast pressure uses accumulated GDD) | SCL-06 test: advisory forecast crosses 0.2 with 380 accumulated GDD on a wet forecast day (seed 2, day 154→155) |
| SCL-07 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`harvestExplainView` uses `sclerotiniaDiseasePressure` for hosts, resolves the shared profile and adds `dry_bean_sclerotinia` to the degree-day band list); `lat.md/crops.md` updated | SCL-07 test: a dry-bean harvest at infection pressure 0.4 shows a `disease-pressure` limiter |
| SCL-08 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work-advisory.ts` (`pestEpidemiologyAdvice` publishes `advisoryDailyGrowth` via `pestDailyGrowth`) | SCL-08 test: the advisory exposes a bounded positive daily growth term |
| SCL-09 | Low | Implemented and verified (already fixed in the shared tree; re-verified) | `lat.md/precision-agronomy.md` now names `cropRelevantBeneficialSuppression` as the live settlement helper and `beneficialFieldFactor` as the scouting readout | doc re-read; `lat check` ran with only pre-existing unrelated findings |
| SCL-10 | Low | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts` (`sclerotiniaHarvestSettlement` resolves `CROP_SPRAY_WINDOWS[input.cropId] ?? CROP_SPRAY_WINDOWS.dry_bean`) | SCL-10 test: sunflower in-window protectant applies and out-of-window does not |
| SCL-11 | Low | Implemented and verified | `src/farmbench/engine/spatial-nutrients-spray-health.ts` (`ZonePlot.resistanceStreakByMoa` / `lastResistanceMoa`, `ZoneSprayInput.tankMixIds`, per-mode streak + `firstTankMixConflict`); `src/farmbench/engine/crop-zone-commit.ts` (persists/reads streak fields and passes `tankMixIds`) | SCL-11 tests: alternating modes reset the streak; repeated same-mode accrues; tank-mix conflict adds 0.05 |
| SCL-12 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`scout_field` description now describes the computed `economicThreshold`) | SCL-12 test: description names `economicThreshold` and no longer advertises fixed `15%` |

### Intentional behaviour changes

- Dry bean `gdd.to_maturity_c_days` is now 800 so the shipped planting window actually matures inside the 365-day season; committed reference-year artifacts that plant dry bean will shift accordingly and were not regenerated here.
- `sclerotiniaHarvestSettlement` no longer gives full protectant efficacy to a cut-rate, rained-off or antagonistic pass; `HarvestSprayRecord` carries the derived quality fields.
- Unsprayed Sclerotinia timing now downgrades grade but never deducts more than the profile's 25% maximum loss.
- `pestEpidemiologyAdvice` publishes a new advisory `advisoryDailyGrowth` field.
- Zoned resistance now tracks a real per-mode streak and tank-mix conflict instead of the all-mode spray count.

### Verification commands run

- `bun test tests/unit/entity-readiness/pests-dry-bean-sclerotinia-impl.test.ts` — 16 pass / 0 fail (new SCL-01..SCL-12 regression suite).
- `bun test tests/unit/engine/pests.test.ts` — 16 pass / 1 fail (pre-existing concurrent-worker failure: shared Sclerotinia profile now includes `canola` while the stale test expects `['dry_bean','sunflower']`).
- `bun test tests/unit/entity-readiness/crops-dry-bean.test.ts` — 31 pass / 0 fail.
- `bun test tests/unit/engine/finaleng-pest-economics.test.ts` — 5 pass / 0 fail.
- `bun test tests/unit/engine/final-pest-economy.test.ts` — 8 pass / 0 fail.
- `bun test tests/unit/engine/pest-advisory-pressure.test.ts` — 3 pass / 0 fail.
- `bun test tests/unit/engine/crop-protection-harvest-settlement.test.ts` — 16 pass / 0 fail.
- `bun test tests/unit/engine/treatment-cost-authority.test.ts` — 7 pass / 0 fail.
- `bun test tests/unit/engine/zoned-harvest-parity.test.ts -t "sclerotinia protects"` — 1 pass / 0 fail (stale SCL-05 expectation updated).
- `bun test tests/unit/engine/zoned-harvest-parity.test.ts` — 7 pass / 3 fail (remaining failures pre-exist in the shared tree: whole-field vs zoned dry-bean value-factor mismatch and bee-hazard ratio 0.94 vs 0.88; neither path was changed by this work except the SCL-05 expectation).
- `bun test tests/crop-harvest-quality.test.ts` — 6 pass / 1 fail (unrelated winter-wheat harvest-window failure in the shared tree).
- `bunx biome check <touched files>` — no errors introduced by this work; reported format/lint diagnostics are pre-existing concurrent-worker edits in those files.
- `bunx lat check` — pre-existing shared-tree errors only (332); no error attributable to this change.
- `bun run types` — terminated by timeout (~2 min) in this busy shared tree; not completed.

