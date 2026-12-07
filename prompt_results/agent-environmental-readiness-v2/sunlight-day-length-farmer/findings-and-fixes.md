# Findings and fixes — sunlight-day-length farmer

Severity-ranked, exact file/symbol fixes. Static read only (`verification.md`).

Tally: **Critical 1 · High 1 · Medium 4 · Low 2** (8 findings).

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
- **Test:** assert a short-day stand's GDD differs between long and short day lengths.

## S-03 · Medium · Two latitudes for one location

- **Where:** `src/farmbench/engine/agronomy.ts#DAYLIGHT_LATITUDE_DEG = 42` vs
  `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR.latitudeDeg = 42.03`.
- **Fix:** `export const DAYLIGHT_LATITUDE_DEG = AMES_ANCHOR.latitudeDeg;`.
- **Test:** day length at day 172 is consistent between the two consumers.

## S-04 · Medium · Duplicate vernalization constant and proxy authority

- **Where:** `agronomy.ts#WINTER_WHEAT_CHILLING_HOURS = 600` vs
  `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`;
  `agronomy.ts#chillingHoursSincePlanting` used as fallback at agronomy.ts:1166.
- **Fix:** import the phenology constant; always seed `vernalizationHours` at
  planting so the elapsed-day proxy is never authoritative.
- **Test:** change the constant in one place and assert both accumulation and
  gate move together.

## S-05 · Medium · Stand can jump multiple stages once vernalization is satisfied

- **Where:** `src/farmbench/engine/phenology.ts#stageForStandGdd`.
- **What:** while unsatisfied it returns `'vegetative'`; once satisfied it
  returns `stageForGdd(gdd, target)` directly. With GDD accrued through the hold,
  one tick can move vegetative → grain_fill/mature, skipping stage-sensitive
  heat/Ky/pest windows.
- **Fix:** cap the transition to one stage per tick, or apply the skipped stages'
  stresses for the elapsed GDD.
- **Test:** a stand held at 0 chill then given full chill advances at most one stage.

## S-06 · Medium · Opaque `growingSeasonShiftDays` scaling of GDD

- **Where:** `src/farmbench/engine/phenology.ts#gddForDay` (line 461) and
  `agronomy.ts#quarterlyCropGdd` parameter.
- **What:** thermal is multiplied by `max(0, 1 + shift/100)` uniformly; the agent
  cannot see the shift or its effect.
- **Fix:** publish the shift and the resulting multiplier in field status;
  validate a sane range.
- **Test:** shift 0 vs 20 changes GDD by 20% and is reported.

## S-07 · Low · Fixed stage fractions for every crop

- **Where:** `src/farmbench/engine/phenology.ts#stageForGdd` (`STAGE_GDD_FRACTIONS`).
- **What:** all crops reach flowering/grain fill at the same fraction of target
  GDD, so stage-gated stresses hit at the wrong physiological point for crops
  with different partitioning.
- **Fix:** allow catalog-supplied stage fractions with the current values as default.

## S-08 · Low · Photoperiod ceiling requires solar; flowering forecast is advisory

- **Where:** `phenology.ts#effectiveGddForDay` (`allowCeiling`) and
  `phenology.ts#predictedFloweringDayFor` (`CALIBRATED_DAILY_GDD`).
- **What:** without a solar input, `photoperiodFactor` is clamped to 1, so long
  days can only penalize; and the flowering forecast uses a constant rate rather
  than realized GDD, so it drifts from the assigned stage.
- **Fix:** recompute the forecast from accrued GDD daily and emit a stage
  transition notice; document the ceiling rule.
