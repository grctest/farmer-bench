# Findings and fixes — sunlight-day-length farmer

Severity-ranked, exact file/symbol fixes. Static read only (`verification.md`).

Tally: **Critical 1 · High 1 · Medium 5 · Low 2** (9 findings; 1 new in the enhancement pass).

---

## S-01 · Critical · A light-sensitive crop cannot mature in-year on seed 1; no light counterfactual

- **Where:** `src/farmbench/engine/phenology.ts#stageForStandGdd` (vernalization
  hold, lines 588-613) + `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`
  (finite 365-day GDD).
- **What:** GDD keeps accruing while a stand is held vegetative; if the season's
  thermal time is insufficient (or chilling never completes), the stand is still
  immature at day 365. There is no run that disables solar/vernalization to
  compare outcomes.
- **Status:** inherited from the prompt's "remaining high-priority caveat";
  mechanism confirmed by code read, exact crop/seed outcome needs a run.
- **Re-verified (enhancement pass):** Needs-runtime, partly resolved. The solar leg is live:
  `solarGddModifier` is called through `effectiveGddForDay` (`phenology.ts:1095`) from
  `quarterlyCropGdd` (`agronomy.ts:1178`), with solar passed at `agronomy.ts:1334`
  (source-verified). The maturity leg (seed-1 stage at day 365) still needs a run; no run was
  authorized, so the evidence class is retained.
- **Fix status:** the advisory it proposes does not exist at initial planting.
  `remainingSeasonGddForDay` exists (`varieties.ts:247`) but is used only for replant advice
  (`tools/registry-work-order-planting.ts:772`), variety ranking (`varieties.ts:290`) and timing
  curves (`timing-curves.ts:867`). Valid as written for the remaining work; no collision found.
- **Fix:** add a counterfactual run mode (solar/vernalization factors forced to
  1) and a season-length-aware planting advisory that refuses a crop whose
  `gddTarget` exceeds `remainingSeasonGddForDay` (`varieties.ts`).
- **Test:** seed 1, plant a high-GDD crop, assert `stage === 'mature'` before day
  365 OR assert the advisory refuses it.

## S-02 · High · Photoperiod and vernalization only apply to `long_day`

- **Where:** `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` lines 1143-1177.
- **What:** `photoperiodFactor`/`vernalizationProgress` are passed only when
  `photoperiodResponseClassForStand(stand) === 'long_day'`. Short-day crops
  (e.g. soybean) and neutral crops never see day length, so the helpers are dead
  for them.
- **Fix:** branch on the response class: long-day uses `dayLength / critical`,
  short-day uses `critical / dayLength`, neutral returns 1; add a per-crop
  vernalization flag independent of the photoperiod class.
- **Re-verified:** the gate is still long-day-only (`agronomy.ts:1143-1144`, vernalization at
  `:1159-1169`, photoperiod at `:1170-1177`) (source-verified).
- **Improved fix:** `CropPhotoperiodResponseClass` is only `'long_day' | 'day_neutral'`
  (`agronomy.ts:267`), so a short-day branch cannot be added without extending the type and the
  crop catalog. Add `'short_day'`, carry `criticalDayLengthHours`/sensitivity per crop in the
  catalog (they are winter-wheat constants today, `agronomy.ts:261-265`), and gate vernalization
  on a catalog vernalization flag rather than the photoperiod class.
- **Test:** assert a short-day stand's GDD differs between long and short day lengths.

## S-03 · Medium · Two latitudes for one location

- **Where:** `src/farmbench/engine/agronomy.ts#DAYLIGHT_LATITUDE_DEG = 42` vs
  `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR.latitudeDeg = 42.03`.
- **Fix:** `export const DAYLIGHT_LATITUDE_DEG = AMES_ANCHOR.latitudeDeg;`.
- **Test:** day length at day 172 is consistent between the two consumers.
- **Re-verified:** `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:259`) vs
  `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:20`) (source-verified). Valid fix.

## S-04 · Medium · Duplicate vernalization constant and proxy authority

- **Where:** `agronomy.ts#WINTER_WHEAT_CHILLING_HOURS = 600` vs
  `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`;
  `agronomy.ts#chillingHoursSincePlanting` used as fallback at agronomy.ts:1166.
- **Fix:** import the phenology constant; always seed `vernalizationHours` at
  planting so the elapsed-day proxy is never authoritative.
- **Test:** change the constant in one place and assert both accumulation and
  gate move together.
- **Re-verified:** both constants are still 600 (`agronomy.ts:256`, `phenology.ts:134`) and the
  elapsed-day proxy is still the fallback (`agronomy.ts:1165-1166`) (source-verified). Valid fix.

## S-05 · Medium · Stand can jump multiple stages once vernalization is satisfied

- **Where:** `src/farmbench/engine/phenology.ts#stageForStandGdd`.
- **What:** while unsatisfied it returns `'vegetative'`; once satisfied it
  returns `stageForGdd(gdd, target)` directly. With GDD accrued through the hold,
  one tick can move vegetative → grain_fill/mature, skipping stage-sensitive
  heat/Ky/pest windows.
- **Fix:** cap the transition to one stage per tick, or apply the skipped stages'
  stresses for the elapsed GDD.
- **Test:** a stand held at 0 chill then given full chill advances at most one stage.
- **Re-verified:** `stageForStandGdd` still returns the GDD-ladder `candidate` directly once the
  vernalization hold no longer applies (`phenology.ts:588-613`) (source-verified). Valid fix.

## S-06 · Medium · Opaque `growingSeasonShiftDays` scaling of GDD

- **Where:** `src/farmbench/engine/phenology.ts#gddForDay` (line 461) and
  `agronomy.ts#quarterlyCropGdd` parameter.
- **What:** thermal is multiplied by `max(0, 1 + shift/100)` uniformly; the agent
  cannot see the shift or its effect.
- **Fix:** publish the shift and the resulting multiplier in field status;
  validate a sane range.
- **Test:** shift 0 vs 20 changes GDD by 20% and is reported.
- **Re-verified:** `gddForDay` still multiplies thermal time by
  `max(0, 1 + growingSeasonShiftDays / 100)` (`phenology.ts:439-462`, scaling at `:461`)
  (source-verified). Valid fix.

## S-07 · Low · Fixed stage fractions for every crop

- **Where:** `src/farmbench/engine/phenology.ts#stageForGdd` (`STAGE_GDD_FRACTIONS`).
- **What:** all crops reach flowering/grain fill at the same fraction of target
  GDD, so stage-gated stresses hit at the wrong physiological point for crops
  with different partitioning.
- **Fix:** allow catalog-supplied stage fractions with the current values as default.
- **Re-verified:** `STAGE_GDD_FRACTIONS` is still one shared table (`phenology.ts:113-133`)
  consumed by `stageForGdd` (`:465-479`) (source-verified). Valid fix.

## S-08 · Low · Photoperiod ceiling requires solar; flowering forecast is advisory

- **Where:** `phenology.ts#effectiveGddForDay` (`allowCeiling`) and
  `phenology.ts#predictedFloweringDayFor` (`CALIBRATED_DAILY_GDD`).
- **What:** without a solar input, `photoperiodFactor` is clamped to 1, so long
  days can only penalize; and the flowering forecast uses a constant rate rather
  than realized GDD, so it drifts from the assigned stage.
- **Fix:** recompute the forecast from accrued GDD daily and emit a stage
  transition notice; document the ceiling rule.
- **Re-verified:** the ceiling is still clamped to 1 unless `allowCeiling` (`phenology.ts:1085`)
  and `allowCeiling` is still tied to a solar input (`agronomy.ts:1175`); the flowering forecast
  still uses `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14`, `:23-39`) (source-verified). Valid
  fix.

---

## New findings (enhancement pass)

## NEW-01 · Medium · Zoned planting drops the crop's upper temperature cutoff, so heat over-credits GDD

- **Where:** `src/farmbench/engine/crop-zones.ts:521-547` (`createCropStand` call, `upperTempC`
  never passed) and `:669` (`gddForDay(stand.baseTempC, input.tMinC, input.tMaxC,
  stand.upperTempC)`); `src/farmbench/engine/crop-zone-commit.ts:245`, `:317`, `:366` pass
  `baseTempC` but no upper cutoff. Contrast the whole-field path
  `src/farmbench/engine/crop-completion.ts:1107-1108`, which passes both `crop.gdd.base_c` and
  `crop.gdd.upper_c`.
- **What:** `gddForDay` defaults `upperTempC` to `Infinity` (`phenology.ts:443`). Every catalog
  crop declares a finite `upper_c` (25-38 °C), but a zoned stand never receives it, so summer
  heat above the crop's optimum keeps adding degree-days. A 5-9 °C heat spike therefore paces
  zoned stands faster than whole-field stands of the same crop.
- **Fix:** thread `crop.gdd.upper_c` through `crop-zone-commit.ts` into the zoned `createCropStand`
  input; add an invariant that a stand with a catalog crop carries `upperTempC`; and replace the
  `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` fallbacks (`crop-zones.ts:136-170`) with catalog values so
  zoned and whole-field planting share one authority.
- **Test (positive):** a zoned corn stand and a whole-field corn stand accumulate the same GDD on
  the same seed/day.
- **Test (negative):** a cool day below both cutoffs leaves both stands unchanged.

---

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| S-01 | Needs-runtime (partly resolved) | Solar modulation is live (`phenology.ts:1095` from `agronomy.ts:1178`); seed-1 maturity leg not run. |
| S-02 | Confirmed | Long-day-only gate at `agronomy.ts:1143-1177`; fix needs a new `'short_day'` class. |
| S-03 | Confirmed | 42 (`agronomy.ts:259`) vs 42.03 (`calibrated-weather.ts:20`). |
| S-04 | Confirmed | 600 duplicated (`agronomy.ts:256`, `phenology.ts:134`); proxy fallback at `:1165-1166`. |
| S-05 | Confirmed | `phenology.ts:588-613`. |
| S-06 | Confirmed | `phenology.ts:439-462` (scaling `:461`). |
| S-07 | Confirmed | `phenology.ts:113-133`, `:465-479`. |
| S-08 | Confirmed | `phenology.ts:1043-1101`, `:23-39`. |
| NEW-01 | New (Medium) | Zoned stands omit `upperTempC`, so heat over-credits GDD (`crop-zones.ts:521-547`, `:669`). |

Counts: 7 confirmed / 0 corrected / 0 invalidated / 1 new (S-01 retained as needs-runtime).
No runtime was re-probed (seed 42, current ruleset, "standard diversified farm", 365 days);
S-01's maturity outcome remains unproven.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| S-01 | Critical | NEEDS-RUNTIME | The seed-1 maturity outcome at day 365 needs a 365-day run; the hold mechanism is still `stageForStandGdd` (`src/farmbench/engine/phenology.ts:588-613`) and the solar leg is live (`agronomy.ts:1178`, `:1334`). The proposed planting advisory against `remainingSeasonGddForDay` (`varieties.ts:247`) is still absent at initial planting. |
| S-02 | High | OPEN | Photoperiod/vernalization are still passed only for the long-day class (`src/farmbench/engine/agronomy.ts:1158-1191`); `CropPhotoperiodResponseClass` is still only long-day or day-neutral (`:282`). No register fix. |
| S-03 | Medium | OPEN | `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:274`) vs `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:20`). No register fix. |
| S-04 | Medium | OPEN | `WINTER_WHEAT_CHILLING_HOURS = 600` (`agronomy.ts:271`) and `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600` (`phenology.ts:134`) still duplicate; the elapsed-day proxy is still the fallback (`agronomy.ts:1180-1181`). Overlaps warm-winter F-60-02/F-60-03 but bundles both legs. |
| S-05 | Medium | OPEN | `stageForStandGdd` still returns the GDD-ladder candidate directly once the vernalization hold lifts (`phenology.ts:588-613`), so one tick can skip stages. No register fix. |
| S-06 | Medium | OPEN | `gddForDay` still applies `max(0, 1 + growingSeasonShiftDays/100)` (`phenology.ts:461`) and the shift is not published to the agent. No register fix. |
| S-07 | Low | BY-DESIGN `src/farmbench/engine/phenology.ts:107-122` | One canonical stage-fraction table is explicit design ("canonical and must not be re-tuned here"), consumed by `stageForGdd` (`:465-479`). Per-crop fractions would be a design change, not a defect. |
| S-08 | Low | OPEN | The ceiling is still clamped to 1 unless `allowCeiling` (`phenology.ts:1084-1091`), and `allowCeiling` is still tied to a solar input (`agronomy.ts:1190`); the flowering forecast still uses `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14`). No register fix. |
| NEW-01 | Medium | OPEN | Zoned `createCropStand` still omits `upperTempC` (`crop-zones.ts:524-550`) and `advanceZoneTick` passes `stand.upperTempC` (undefined becomes `Infinity`) to `gddForDay` (`:672`); the whole-field path passes `crop.gdd.upper_c` (`crop-completion.ts:1107-1108`). No register fix. |

Counts: 9 dispositioned - 0 fixed, 0 duplicate, 1 by-design, 0 deferred, 7 open, 1 needs-runtime.
<!-- closure-pass:end -->
