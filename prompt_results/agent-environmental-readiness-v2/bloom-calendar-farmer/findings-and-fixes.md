# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/33-bloom-calendar-farmer.md`.

Method: `doc-verified` + `source-verified` + fixed-seed `runtime-probed` (no live model provider). Every finding names the files and symbols to change.

## Verdict

The bloom-calendar honey loop is **live end-to-end** — the calendar, bloom bonus, placement factor, nectar season and mow blackout all reach the daily honey-gain equation and change settlement. The remaining work is in readout consistency, state persistence and the cash-crop mowing path, not in the core mechanic.

## Severity-ranked findings

### F1 — [Medium] Bloom-derived floral purity is computed but never persisted; harvest re-grades at the 92% default

- **Evidence**: `runtime-probed` (P7/P8); `source-verified`.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` computes `honeyMoisturePct` and `honeyFloralPurityPct` (`blooming ? 92 : bloomActive ? 88 : 80`) and returns them, but `src/farmbench/engine/bees.ts#createApiarySystem` destructures neither and its returned `ApiaryState` omits both fields. `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` (`gradeForEntry`/`storageQualityForEntry`) then uses `entry.honeyFloralPurityPct ?? 92`, so a dearth hive graded `storedGrade: C` settles a lot at grade A. Probe: tick stored C while harvest returned A (seed `bloom-probe-8`).
- **Fix**: in `src/farmbench/engine/bees.ts#createApiarySystem` destructure `honeyMoisturePct` and `honeyFloralPurityPct` from `settleApiaryWinterAndStorage` and spread them onto the returned entry (`honeyMoisturePct, honeyFloralPurityPct`). Optionally also cap the harvest lot grade by `entry.storedGrade` in `registry-apiary-harvest.ts`.
- **Test**: extend `tests/unit/engine/apiary-calibrated-forage.test.ts` or `tests/unit/engine/apiary-hive-management.test.ts` with "a dearth-season tick persists `honeyFloralPurityPct` and harvest cannot grade above the stored grade".

### F2 — [Medium] No way to mow a blooming cash crop (blackout only reachable for pasture/forage)

- **Evidence**: `source-verified`; `runtime-probed` (P4).
- `field.lastForageCutDay` is stamped only by `src/farmbench/tools/registry/field-work.ts` (`manage_pasture action=cut`) and `src/farmbench/engine/forage.ts#beginForageCut` (alfalfa/cover_mix). `manage_pasture assign` refuses a crop field (`FIELD_HAS_CROP`), and `terminate_crop` (`src/farmbench/engine/crop-completion.ts`, `kind === 'terminate_crop'`) clears the stand without a dated 45-day window. So a flowering canola/sunflower/cut-flowers field cannot be mown to trigger `FORAGE_CUT_NECTAR_WINDOW_DAYS`.
- **Fix**: add a `mow_crop` (or `cut_crop`) action to the field-work registry that, for a `BLOOM_CROPS` stand, converts the cut to forage (or removes the stand) and sets `lastForageCutDay: state.clock.day`, `lastForageCutYearIndex: state.clock.yearIndex`; alternatively extend `manageBees`/`manage_forage` `mow_forage` to accept `bloomCover` cuts. Reuse the existing `bloomBonusForField` cut branch so no new rule is invented.

### F3 — [Medium] Bloom state disagrees across readouts for the same hive and day

- **Evidence**: `runtime-probed` (P3, P11); `source-verified`.
- `src/farmbench/engine/observe-views.ts` (`projectApiaryBlocks`) uses `apiaryBloomActive(clock.day)` for `inBloom` and `forageGates.bloom` (calendar only); `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` defaults `bloomActive` to `true` and ignores the field when the caller passes nothing; `src/farmbench/engine/observe-views.ts#fieldNectarWindow` requires `blooming && apiaryBloomActive(clock.day)`; `manageBeesForageReport` ignores `lastForageCutDay`. Probe at day 85 with flowering canola: quality/inspect `true`, observation `false`, field readout `false`, `forage_report` `true`; the tick pays the 1.25 bloom bonus.
- **Fix**: compute one `bloomActive` per colony from `apiaryObservationProjection` (field-aware) and project that value into `observe-views.ts` (`inBloom`, `forageGates.bloom`) and `fieldNectarWindow` (drop the `apiaryBloomActive` conjunction; the tick does not apply it to a seamed stand). In `manageBeesForageReport` replace the `stand.stage === 'flowering'` check with `bloomBonusForField` (including `cutOrdinal`/`clockOrdinal`) so a mown field reports dearth.

### F4 — [Medium] The nectar season window and bloom-window labels are never published

- **Evidence**: `source-verified`; `runtime-probed` (P1, P9).
- `src/farmbench/catalog/data/apiary/apiary.json` holds `nectar_season_start_day: 60`, `nectar_season_end_day: 240`, `daily_nectar_flow_kg: 0.08`, `near_bloom_placement_factor: 1.15`, none of which appear in `get_apiary_quality` or `get_observation`. `observe-views.ts` (`bloomCalendar`) drops the `forage` name from `APIARY_BLOOM_CALENDAR` rows. The `apiary:bloom` alert has no enabling tool or next-window date.
- **Fix**: add a `nectarSeason: { startDay, endDay, active, dailyNectarFlowKg }` block to `apiaryObservationProjection` and to `projectApiaryBlocks`; add `forage` to each `bloomCalendar` row; enrich `apiaryAlerts`' `apiary:bloom` alert with `enablingTool: 'get_apiary_quality'` and the next window's `startDay`.

### F5 — [Low] `apiaryObservationProjection` publishes `forageGates.bloom = 1` unconditionally

- **Evidence**: `runtime-probed` (P11).
- `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` calls `forageGateFactors({ ..., blooming: true })`. The `manage_bees inspect` gate breakdown never shows the 0.3 bloom/dearth gate.
- **Fix**: pass `blooming: bloomActive || nectarBlackout` (or `bonus.blooming`) into the `forageGateFactors` call in `apiaryObservationProjection`.

### F6 — [Low] `get_apiary_quality` and `manage_bees` schemas omit arguments their handlers read

- **Evidence**: `runtime-probed` (P10); `source-verified`.
- `src/farmbench/tools/input-schema-fallbacks.json` exposes `site_kind` but `manageBeesPlace`/`manageBeesReposition` read `site`; `get_apiary_quality` exposes no `colonyId` although `foundation.ts#apiaryQuality` reads it. Undeclared args pass validation but a schema-following model gets `VALIDATION_ERROR` + `allowedSites`.
- **Fix**: add `site` and `colonyId` to the per-tool/`all` arg key table so `toolViewFor(...).inputSchema` advertises them.

### F7 — [Low] Honey-only calibrated surplus band is not reached at the shipped nectar flow

- **Evidence**: `runtime-probed` (P6); `source-verified`.
- At seed `bloom-probe-6` the best fixed-year hive (bloom + `near_bloom`) peaks at 16.67 kg (36.7 lb), below `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` (55–75 lb) that the provisional `calibrated-apiary-rules` row publishes. `daily_nectar_flow_kg = 0.08` over 181 nectar days caps the harvest.
- **Fix**: either raise `daily_nectar_flow_kg` in the apiary catalog to ~0.12–0.15 (and re-check `provisional` and `source-register` tolerances) or update `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` to the achieved band; add a calibration test that a full-bloom seeded year lands inside the published band.

### F8 — [Low] `BLOOM_CROPS` contains unreachable ids; perennial orchard bloom never pays

- **Evidence**: `source-verified`.
- `src/farmbench/engine/pollination-crops.ts#BLOOM_CROPS` = `['potato', ...Object.keys(CROP_POLLINATION)]` includes `apple`, `almond`, `cucumber`, `melon`, `berry` (not in `CROP_IDS`, `src/farmbench/catalog/schemas.ts`) and no code reads a perennial block for apiary forage (`bees.ts`, `apiary-quality.ts`).
- **Fix**: either trim `BLOOM_CROPS` to reachable annual ids and add a perennial bloom read (`field.perennialBlock?.cropId`) in `bloomBonusForField`/geography, or document in the tool description that orchards are not nectar sources.

### F9 — [Low] Dead duplicate `forageReadoutFor` in the engine

- **Evidence**: `source-verified` (identifier occurrences: 1 definition, 0 callers).
- `src/farmbench/engine/apiary-quality.ts#forageReadoutFor` is an unwired twin of `src/farmbench/tools/livestock/registry-livestock-bees.ts#forageReadoutFor` (which `foundation.ts` imports). Two copies of the state-derived readout can drift.
- **Fix**: delete the engine copy or switch `foundation.ts`/`registry-livestock-bees.ts` to the engine export and remove the tool copy.

### F10 — [Low] `cutBlackoutUntilDay` is not year-normalised and the blackout `enablingTool` is wrong

- **Evidence**: `source-verified`.
- `fieldNectarWindow` and `apiaryObservationProjection` return `cutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS` as a raw integer (can exceed 365) and `enablingTool: 'harvest_field'` while in blackout.
- **Fix**: return `{ untilYearIndex, untilDay }` via `calendarDateFromRunDay` (clamp to the crop year) and set `enablingTool: 'manage_forage'` (or `'get_field_status'`).

### F11 — [Low] `forage_report` accepts caller-supplied weather/bloom overrides

- **Evidence**: `source-verified`.
- `manageBeesForageReport` uses `tMaxC/tMinC/windMs/precipMm/blooming/smokeIndex` from args when present, so the printed index can be arbitrarily set by the caller (no state mutation, but the readout is not state-derived).
- **Fix**: mark those fields as `dry_run`/explicit simulation inputs in the description, or derive them from `weatherForStateRead` and `bloomBonusForField` unconditionally.

### F12 — [Low] Winter silently consumes the honey pool with no pre-winter harvest alert

- **Evidence**: `runtime-probed` (P6); `source-verified`.
- `bees-winter-storage.ts` consumes the 60 lb/hive reserve from `colony.honeyKg` outside the nectar season; all four P6 runs ended the year at `yearEndHoney: 0`, and no alert names the day-240 harvest deadline.
- **Fix**: add an `apiaryAlerts` entry near `nectar_season_end_day - 14` directing the agent to harvest before winter, using `enablingTool: 'manage_bees action=harvest'`.

## Notes

- Prompt caveat "flat 30-day months" is stale: `src/farmbench/core/calendar.ts` uses real no-leap month lengths; verified.
- Out-of-scope pre-existing test failures observed while checking this lens: `E03 named derived observation fields > publishes vernalization hours and shortfall from stand state` and `HB-11 caller fee is ignored and the state-derived offer fee is used` (both unrelated to bloom/nectar).
- All `src/`, tests, catalogs, config and `lat.md/` were left unmodified.


---

## Implementation status (2026-12-30)

All twelve findings, plus the ancillary readout and schema issues recorded in the per-stage documents, are **Implemented and verified** against the current tree. No item was left partially implemented or deferred.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `src/farmbench/engine/bees.ts#createApiarySystem` now destructures and persists `honeyMoisturePct` and `honeyFloralPurityPct` from `settleApiaryWinterAndStorage` on `ApiaryState` | `apiary-bloom-calendar.test.ts` → "F1: the apiary tick persists bloom-derived honey quality" and "F1: harvest grades from persisted purity instead of the 92% default" (purity 88% persists → harvest lot grade B, not default A) |
| F2 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`manage_pasture` new `action=mow_crop`) imports `BLOOM_CROPS` + `cutBlackoutUntilDate`; removes the bloom stand and stamps `lastForageCutDay`/`lastForageCutYearIndex` | `apiary-bloom-calendar.test.ts` → "F2: manage_pasture mow_crop terminates a bloom stand and starts the blackout" (bloomActive false, basis mown, `enablingTool: manage_forage`, cut blackout day = 120 + 45) |
| F3 | Medium | Implemented and verified | `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` (seam-field bloom vs wildflower calendar), `src/farmbench/engine/observe-views.ts#fieldNectarWindow` (dropped the `apiaryBloomActive` conjunction), `projectApiaryBlocks` (real `inNectarSeason`, per-colony bloom) | `apiary-bloom-calendar.test.ts` → "F3/F4: bloom state and nectar season agree across readouts" (day 85 flowering canola: quality, observation, inspect projection, field status all agree true) |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/apiary-bloom.ts` (`nectarSeasonView`, `bloomCalendarBands`, `nextBloomWindow`), `apiary-quality.ts` projection `nectarSeason`, `observe-views.ts#projectApiaryBlocks` `nectarSeason` + forage names, `bees.ts#apiaryAlerts` bloom alert `enablingTool` + `data.nextWindowStartDay`, `foundation.ts` `get_apiary_quality` `nectarSeason`/`nectarWindow` | `apiary-bloom-calendar.test.ts` → "F3/F4" (`nectarSeason` 60–240 active with 0.12 flow; `bloomCalendar[0].forage === 'dandelion'`) and "F12" mounted bloom alert |
| F5 | Low | Implemented and verified | `apiary-quality.ts#apiaryObservationProjection` `forageGates.bloom` derives from effective `bloomActive`; `forageGateFactors` grounded now independent of bloom | `apiary-bloom-calendar.test.ts` → "F5: inspect forage gates report the dearth bloom factor" (0.3 on a vegetative seam) |
| F6 | Low | Implemented and verified (already present in tree at audit follow-up) | `src/farmbench/tools/input-schema-fallbacks.ts` common handler key table exposes `site` and `colonyId` | `apiary-bloom-calendar.test.ts` → "F6: public tool schemas advertise site and colonyId" |
| F7 | Low | Implemented and verified | `src/farmbench/catalog/data/apiary/apiary.json` `daily_nectar_flow_kg` 0.08 → 0.12; `apiary.ts`/`manage_bees` description documents the calibrated band behaviour | `bees.test.ts` → "keeps seasonal honey production in the supplied per-hive range" updated to assert `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` (passed at 63.5 lb); `apiary-bloom-calendar.test.ts` → "F7: a healthy seeded season reaches the calibrated surplus-honey band" |
| F8 | Low | Implemented and verified | `src/farmbench/engine/pollination-crops.ts` `BLOOM_CROPS` trimmed to reachable annual `CROP_IDS`; `apiary.ts` description notes perennial orchard blocks are not nectar sources | `apiary-bloom-calendar.test.ts` → "F8: BLOOM_CROPS only names reachable planted crops" |
| F9 | Low | Implemented and verified | removed dead `forageReadoutFor` from `src/farmbench/engine/apiary-quality.ts`; kept the single caller-facing wrapper in `registry-livestock-bees.ts` | `apiary-bloom-calendar.test.ts` → "F9: the engine exposes no duplicate forageReadoutFor" |
| F10 | Low | Implemented and verified | `apiary-bloom.ts#cutBlackoutUntilDate`; `cutBlackoutUntilYearIndex` added to `ApiaryNectarWindowProjection` / `NectarWindowReadout` / `ApiaryObservationProjection`; blackout `enablingTool` changed to `manage_forage` | `apiary-bloom-calendar.test.ts` → "F10: blackout dates normalise across the crop-year boundary" (cut day 350 → `cutBlackoutUntilYearIndex: 1`, `cutBlackoutUntilDay: 30`) and F2 test |
| F11 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesForage` now derives weather/bloom/smoke from state; caller overrides returned as `ignoredArgs` with note | `apiary-bloom-calendar.test.ts` → "F11: forage_report ignores caller weather and bloom overrides" |
| F12 | Low | Implemented and verified | `bees.ts#apiaryAlerts` now emits `apiary:harvest_deadline` near `nectar_season_end_day - 14` with `enablingTool: 'manage_bees action=harvest'` when standing honey exists | `apiary-bloom-calendar.test.ts` → "F12: pre-winter honey harvest deadline and bloom alerts are actionable" |
| 01 #4 | Low | Implemented and verified | `observe-views.ts#projectApiaryBlocks` picks the colony's seam field for `nectarWindow`; unseamed colonies publish a wildflower-window readout | `apiary-bloom-calendar.test.ts` → "F4/01#4: observation apiary nectar window follows the colony seam field" |
| 02 #2 | Low | Implemented and verified | `apiary.ts` `manage_bees` description documents that `near_bloom` without a seam still earns the placement factor on the wildflower calendar; no hidden rule added | source + description read; `agents` tests still pass for existing `near_bloom` placement |
| 02 #4 | Low | Implemented and verified | `registry-livestock-bees-actions.ts#manageBeesPlace` `placementConfigured` error now publishes `enablingTool: 'manage_bees action=reposition'` | `apiary-bloom-calendar.test.ts` → "02#4: a second placement points at reposition" |
| 03 #3 | Low | Implemented and verified | `observe-views.ts#fieldNectarWindow` no longer gates bloom on the wildflower calendar; a flowering field outside wildflower windows reports `bloomActive: true` (matches the tick's seam-field bonus) | `apiary-bloom-calendar.test.ts` → "F3/F4" at day 85 (outside the Apr–May / Jun–Aug wildflower windows) |

### Intentional behaviour changes

- `daily_nectar_flow_kg` was raised from `0.08` to `0.12` kg/hive/day so a healthy seeded season can actually reach the published `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` band (55–75 lb). The calibrated band itself was not weakened.
- `BLOOM_CROPS` no longer advertises unreachable ids (`apple`, `almond`, `cucumber`, `melon`, `berry`, `buckwheat`); perennial orchard blocks are documented as non-nectar sources.
- `cutBlackoutUntilDay` is now normalised to a 1–365 crop-year day and paired with `cutBlackoutUntilYearIndex`; the blackout hint now names `manage_forage` instead of `harvest_field`.
- `forageGateFactors` now treats driving rain as grounding independently of a bloom flag (matches the published "driving rain grounds foragers" rule).
- `manage_bees action=forage_report` is state-derived: caller weather/bloom overrides are ignored and listed in `ignoredArgs`.
- `manage_pasture` gained `action=mow_crop` for bloom-crop stands.

### Verification commands run (implementation pass)

See `verification.md` at the bottom for the full command/exits recorded after this change.
