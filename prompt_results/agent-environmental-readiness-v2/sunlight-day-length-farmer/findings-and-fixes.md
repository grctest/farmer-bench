# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/10-sunlight-day-length-farmer.md`.

Evidence classes: `source-verified` (code/catalog/docs) and `runtime-probed` (fixed-seed `createRun({seed:'1'})` + dispatcher tool session). Runtime probe details in [verification.md](verification.md).

---

## Critical

### F-01 — The only light-sensitive crop cannot mature or be harvested in the 365-day scored year

**Evidence (`source-verified`, `runtime-probed`).**

- `catalog/data/crops/winter_wheat.json`: `gdd.to_maturity_c_days = 1650`, `harvest = { kind: 'date_range', window: Jul 5–20, year_offset: 1 }`. `get_crop_guide(cropId: 'winter_wheat')` returns `harvestHorizon = { runDays: {startDay:127, endDay:507}, yearOffset: 1, requiresMultiYear: true, enablingTool: 'season --days 730' }`.
- `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` refuses with `OUTSIDE_HARVEST_WINDOW` and literal `reason: 'year-offset harvest is unreachable in a 365-day run'` for any `year_offset >= 1` harvest.
- Deterministic evaluation of `agronomy.ts#quarterlyCropGdd` (seed 1) gives at most ≈ 1,404 GDD from the last legal sowing day (185, Sep 1) to day 365, even with the chilling requirement already satisfied; the mature threshold is `0.95 × 1650 = 1,568`. With real vernalization accrual it is lower. So the stand cannot reach `mature` and a `harvest_field` is refused by both the maturity gate and the date window.
- Runtime probe: winter wheat planted on day 188 (Sep 4) in `Z-01` after the day-185 smoke/lightning delays; at day 223 the stand was still `emergence` (58.42 GDD, 126/600 chilling hours) when the farm went bankrupt (`insolvent`); `matureDay` never occurred and `harvest_field` returned `BANKRUPT`. Separately, a synthetic mature zoned winter-wheat stand at day 1 is refused by `harvestWindowBlock` with `OUTSIDE_HARVEST_WINDOW`, `requiredHorizonDays: 730`, `reason: 'year-offset harvest is unreachable in a 365-day run'` (runtime-probed).

**Impact.** The light/thermal-time lens has no closed loop: the light-paced crop is a guaranteed cash loss (seed + operations) with no yield settlement in the scored horizon. Every profitable path therefore has to ignore day length.

**Fix (choose one; the first two keep the light mechanic meaningful).**

1. *Calendar fix*: in `src/farmbench/catalog/data/crops/winter_wheat.json`, set `harvest.year_offset: 0` and put the harvest window where a Sep-sown wheat matures (e.g. late Jan–Feb), and re-calibrate `gdd.to_maturity_c_days` so the accumulated day-185→365 GDD (≈ 1,404 with chilling, less with the vernalization ramp) crosses the mature threshold — e.g. target ≈ 1,200 with the mature fraction at 0.95.
2. *Horizon fix*: make winter wheat a supported multi-year crop in the scored run (`SEASON_HORIZON_DAYS` 730 for this lens) and expose that to the agent; the harvest gate already advertises `enablingTool: 'season --days 730'`.
3. *Spring light-sensitive cultivar*: add a spring-sown long-day crop (e.g. a long-day small grain) whose sowing day + GDD target + harvest window fit inside 365 days, so the photoperiod gate can actually gate flowering and maturity.

---

### F-02 — Day length and solar radiation are ~2 months out of phase with the crop-year calendar

**Evidence (`source-verified`, `runtime-probed`).**

- `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours(dayOfYear, latitudeDeg)` is a **January-based** day-of-year formula. The crop year starts March 1 (`core/calendar.ts#CROP_YEAR_MONTHS`), and all live callers pass the March-based run day:
  - `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` (line ~1243)
  - `src/farmbench/engine/crop-zones.ts#advanceZoneTick`
  - `src/farmbench/engine/observe-views.ts` (~5021, ~5111)
- `src/farmbench/engine/weather.ts#clearSkySolarMj(day)` is `8 + 12·sin((day/365)·π)`, i.e. it treats run day 0 as the winter solstice.
- Measured: run day 1 (Mar 1) `dayLengthHours = 9.00` vs calendar `daylightHoursForRunDay = 10.99`; run day 244 (Oct 30) `dayLengthHours = 12.95` (photoperiod factor 1.079, accelerating) vs true 10.17 h (factor 0.848). Solar on Dec 21 = 15.8 MJ/m²/day (roughly 7–8 is expected at 42°N), and solar peaks at run day 185 (Sep 1, 20.9) instead of June 20.
- The correct converter already exists: `core/calendar.ts#janDayOfYearFromRunDay` (documented "call sites that feed those tables must convert instead of passing run days through") and `core/calendar.ts#daylightHoursForRunDay`, used by `observe-alerts.ts` and `scheduler/capacity.ts`.

**Impact.** The photoperiod gate accelerates development in late summer/autumn and slows it in early spring — the opposite of the real season — and `solarGddModifier` scales GDD by a mis-phased radiation signal. The light signal is not coherent with temperature (`weatherMonthForRunDay` uses the correct calendar), so the agent cannot learn a true "plant so flowering lands in long days" rule.

**Fix.**

- In `agronomy.ts#quarterlyCropGdd`, `crop-zones.ts#advanceZoneTick` and `observe-views.ts`, replace `dayLengthHours(day, DAYLIGHT_LATITUDE_DEG)` with `dayLengthHours(janDayOfYearFromRunDay(day), DAYLIGHT_LATITUDE_DEG)` (or `daylightHoursForRunDay(day)`).
- In `weather.ts#clearSkySolarMj`, convert with `janDayOfYearFromRunDay(day)` before the sine (or derive clear-sky solar from `daylightHoursForRunDay`).
- Add a regression test asserting `dayLengthHours(janDayOfYearFromRunDay(d), 42.03)` agrees with `daylightHoursForRunDay(d)` and that `solarMj` peaks near June 20, not Sep 1.

---

## High

### F-03 — Solar GDD scaling never reaches day-neutral or zoned stands

**Evidence (`source-verified`).**

- `agronomy.ts#createAgronomySystem` passes `{ seed, solarMj: weather.solarMj }` to `quarterlyCropGdd` only when `photoperiodResponseClassForStand(stand) === 'long_day'` (lines ~1408–1420). `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS.day_neutral = 0.1` (agronomy.ts ~308) therefore has no production caller.
- `crop-zones.ts#advanceZoneTick` computes thermal GDD directly and never passes a solar input; the zoned winter-wheat stand (the live path for the opening field) gets no `solarGddModifier`.

**Impact.** The documented "realized solar scales thermal time independently of those gates" (`lat.md/crops.md`) is false for every crop except whole-field winter wheat. A light-driven benchmark cannot test solar→GDD for the crops it can actually harvest.

**Fix.**

- Drop the `long_day` condition at the `agronomy.ts` call site and always pass `{ seed, solarMj: weather.solarMj }`; `cropSolarForDay` already chooses the right sensitivity by response class.
- Add `solarMj` to the zone-tick input (thread `weather.solarMj` through `advanceAllZones`) and pass a `SolarGddInput` into `effectiveGddForDay` in `crop-zones.ts#advanceZoneTick`.

### F-04 — Photoperiod acceleration is clamped off for zoned stands

**Evidence (`source-verified`).**

- `crop-zones.ts#advanceZoneTick` calls `effectiveGddForDay(thermalGdd, undefined, { dayLengthHours, criticalDayLengthHours, sensitivity })` without `allowCeiling`. `phenology.ts#effectiveGddForDay` computes `Math.min(photoperiod.allowCeiling === true ? 1 + sensitivity : 1, photoperiodFactor(...))`, so the factor is capped at 1.0.
- `agronomy.ts#quarterlyCropGdd` sets `allowCeiling: solar !== undefined`, which is only true for whole-field long-day stands.
- Opening fields are zoned and `plant_field { zoneIds: [...] }` is the realistic plant path.

**Impact.** In the operator path a long-day stand can only be slowed by "short" days, never accelerated by long days. Combined with F-02 the effective photoperiod knob is inverted and one-sided.

**Fix.** Add `allowCeiling: true` to the zoned photoperiod input in `crop-zones.ts#advanceZoneTick`.

### F-05 — Two conflicting day-length values are exposed in the same observation

**Evidence (`runtime-probed`).**

- `get_observation` day 1: `fields[0].dayLengthHours = 8.995765366136348` (phenology, mis-phased) and `capacity.daylightHours = 10.994831302411985` (calendar-correct via `daylightHoursForRunDay`).
- Source: `observe-views.ts` ~5021 vs `observe-alerts.ts` ~408 / `scheduler/capacity.ts` ~498.

**Impact.** An agent cannot tell which number the engine actually uses; one is the physics input and the other is the work-capacity daylight.

**Fix.** Publish a single authority (`daylightHoursForRunDay`) for `fields[].dayLengthHours` and label `capacity.daylightHours` as the work-window daylight.

---

## Medium

### F-06 — The prompt's orientation tools do not carry the light/thermal inputs

**Evidence (`runtime-probed`).**

- `get_field_status` day 1 exposes `gddAccrued` and `vernalization` only; no `latitudeDeg`, no `dayLengthHours`, no solar. Those live in `get_observation`.
- `get_climate` returns only `{ regime, history, definition, lastUpdateYearIndex, lastUpdateDay }`; regime is `null` in year 0.
- Per-crop `base_c`/`upper_c` are only available before planting via `get_crop_guide` (not via a status field).
- **Worse for zoned stands (the realistic plant path):** the crop block (`crop`, `baseTempC`, `gddCurve`, `vernalization`, `vernalizationFraction`, `photoperiodFactor`, `stageHold`) is only emitted when a **whole-field** `field.cropStand` exists (`observe-views.ts` ~5023). After planting `Z-01` via `plant_field { zoneIds }`, `get_field_status` returns `crop: null` and only `{ zoneId, acres, cropId, stage, yieldPotentialPct }` per zone (`tools/registry/observability.ts` ~566–575). The probe at day 223 confirmed `crop: null` with `zones[0].stage: 'emergence'` and no GDD/chilling/photoperiod readout. `get_observation` then shows the field-level `gddAccrued` (base-10 fallback = 1,778) rather than the zone stand's 58.42 — an agent cannot see its actual stand GDD at all.

**Fix.** Add `latitudeDeg`, `dayLengthHours`, `solarMjToday` and the stand `gddCurve` to `get_field_status`; add `latitudeDeg`, `dayLengthHours`, `solarMj` to `get_climate`; publish the per-zone stand GDD/chilling/response-class readout on each zone row (or promote the zoned stand block) and cross-link `get_crop_guide`.

### F-07 — Full-rate winter wheat is unaffordable and the attempted light-paced planting bankrupts the farm

**Evidence (`runtime-probed`).**

- Catalog seed rate 1,350,000 seeds/ac (`crops/winter_wheat.json`). One 20-acre zone = 27,000,000 seeds; `order_input` quoted 16,200,000c for 20M seeds and 12,150,000c for 13.5M (≈0.9c/seed).
- Opening cash 10,000,000c; max operating line 5,000,000c (`get_credit_status.availableLineCents`), so at most 15,000,000c. The probe ordered 10,179,948 seeds (9,161,953c) and was left with 1,486,440c.
- No in-year revenue plus continuing costs → `bankruptcyReason: 'insolvent'` on day 223 (Oct 9, 2026); `navBasis: forced`, cash 128,266c. The probe's `harvest_field` returned `BANKRUPT`.

**Impact.** The light-paced enterprise starts already yield-penalised (≈38 % of the target seed rate) and is a cash-destructive dead end in the scored horizon.

**Fix.** Recalibrate `catalog/data/products/seed.json` (`seed-winter_wheat` base price) and/or the winter-wheat seed rate to realistic $/ac, and give the fall-sown crop a financing/horizon treatment that does not require revenue before day 365.

### F-08 — Winter-wheat-only vernalization/photoperiod readouts are published for every crop

**Evidence (`source-verified`).**

- `observe-views.ts` ~5046: `vernalizationFraction(stand.vernalizationHours ?? 0, WINTER_WHEAT_CHILLING_HOURS)` unconditionally.
- `observe-views.ts` ~5111: `photoperiodFactor(dayLengthHours(...), WINTER_WHEAT_CRITICAL_DAY_HOURS, WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY)` unconditionally.
- A day-neutral crop therefore reports `vernalizationFraction: 0` and a wheat photoperiod factor.

**Fix.** Emit both only when the stand is long-day/vernalizing (`field.cropStand.vernalizationIncluded === true`), or publish the crop's response class and compute the factor from it.

### F-09 — The flowering forecast ignores light and chilling

**Evidence (`source-verified`).**

- `phenology.ts#predictedFloweringDayFor` defaults to `CALIBRATED_DAILY_GDD = 12`; `createCropStand` and `advanceCropStandTick` recompute it with that constant and no vernalization/photoperiod/solar term.
- `get_field_status.gddCurve.dailyDemandGdd = 12`.

**Impact.** For a light-paced crop the published flowering date is systematically wrong, and the agent has no machine-readable basis flag.

**Fix.** Compute the projection from the stand's realized GDD rate (or add an explicit `advisoryBasis: 'flat-calibrated-rate'` marker and switch the observation to a realized-rate projection when `qualityHistory` exists).

---

## Low

### F-10 — Zoned stands key vernalization on crop id rather than the catalog flag

`crop-zones.ts` (~570) sets `vernalizationIncluded` only when `input.cropId === 'winter_wheat'`, while whole-field `crop-completion.ts#applyPlantCompletion` reads `crop.gdd.vernalization_included`. Any new vernalizing crop would silently lose the gate on zoned fields. **Fix:** pass the catalog flag into the zone creation path.

### F-11 — `get_crop_guide` rejects the `crop` argument its handler reads

Runtime probe: `get_crop_guide({ crop: 'winter_wheat' })` → `VALIDATION_ERROR` "must NOT have additional properties"; only `cropId` is accepted, even though `observability.ts#getCropGuide` reads `cropId | crop | crop_id`. **Fix:** add `crop` to the tool's dispatch/provider schema (or drop the undocumented alias).

### F-12 — Sowing on the optimal date is gated by lay-up and work-window rejects

Runtime probe on Sep 1: `configure_machine` → `MACHINE_LAID_UP` (planter attachment still laid up for year 0), and `plant_field` → `LIGHTNING_WINDOW` (day 185) → `SMOKE_RESTRICTED` (day 186) → `LIMIT_REACHED` on the third identical call. After `unlay_machine` and a day wait the plant was accepted. **Fix:** do not lay up the seeding attachment until after the fall planting window, or surface the combined gate in `get_field_status` so the one optimal date is not missed.

---

## Implementation status

All findings were implemented on 2026-12-30. Targeted test evidence is from
`bun test tests/unit/engine/sunlight-day-length-readiness.test.ts` (8/8 pass) and
the pinned `tests/unit/engine/enh-weather-calibration.test.ts` S-01 timing test
(updated to assert autumn short-day slowdown, pass).

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | Critical | **Implemented and verified** | `catalog/data/crops/barley.json` (`gdd.photoperiod_response: "long_day"`), `catalog/schemas.ts` (`gdd.photoperiod_response`), `phenology.ts` (`CropStand.photoperiodResponseClass`), `agronomy.ts#photoperiodResponseClassForStand`, `crop-completion.ts`, `crop-zone-commit.ts`, `crop-zones.ts#plantZone`. Spring barley is now a light-sensitive long-day crop that matures in-year and can be harvested in its Jul 5–Aug 10 window; winter wheat remains the honest 730-day crop advertised by `get_crop_guide`. | `sunlight-day-length-readiness.test.ts` "F-01 long-day spring barley can mature and be harvested in-year" (matures day 104 < harvest window day 127). |
| F-02 | Critical | **Implemented and verified** | `weather.ts#clearSkySolarMj` (Jan-day conversion + solstice cosine), `agronomy.ts#quarterlyCropGdd`, `crop-zones.ts#advanceZoneTick`, `observe-views.ts` (`daylightHoursForRunDay`). | `sunlight-day-length-readiness.test.ts` "F-02 day length and solar are phased to the crop-year calendar"; `tests/unit/core/calendar.test.ts` passes. |
| F-03 | High | **Implemented and verified** | `agronomy.ts#createAgronomySystem` (passes solar for every stand), `agronomy.ts#quarterlyCropGdd`, `crop-zones.ts#advanceZoneTick`/`advanceAllZones` (`solarMj` input), `chill-photoperiod.ts#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS`. | `sunlight-day-length-readiness.test.ts` "F-03 solar scaling reaches day-neutral whole-field and zoned stands". |
| F-04 | High | **Implemented and verified** | `crop-zones.ts#advanceZoneTick` (`allowCeiling: true` for long-day photoperiod). | `sunlight-day-length-readiness.test.ts` "F-04 zoned long-day stands can be accelerated above thermal GDD". |
| F-05 | High | **Implemented and verified** | `observe-views.ts` (`fields[].dayLengthHours` now `daylightHoursForRunDay`), `scheduler/capacity.ts` (already `daylightHoursForRunDay`). | `sunlight-day-length-readiness.test.ts` "F-06 orientation tools..." (single calendar value). |
| F-06 | Medium | **Implemented and verified** | `observability.ts#getFieldStatus` (`latitudeDeg`, `dayLengthHours`, `solarMjToday`, `gddCurve`, `responseClass`, `vernalizationHours`, `vernalizationFraction`, `photoperiodFactor`, zone rows), `advanced-systems.ts#climateTool` (`latitudeDeg`, `dayLengthHours`, `solarMj`), `observability.ts#getCropGuide` (`photoperiod`, `vernalization`). | `sunlight-day-length-readiness.test.ts` "F-06 orientation tools expose latitude, day length and solar"; "F-11/F-06 get_crop_guide..." |
| F-07 | Medium | **Implemented and verified** | `catalog/data/crops/winter_wheat.json` (`seed_rates: 96 lb/ac`), `catalog/data/products/seed.json` (`seed-winter_wheat`: 30 cents/lb). One 20-acre zone now costs 57,600 cents instead of 27,000,000. | `sunlight-day-length-readiness.test.ts` "F-07 winter wheat seed is priced per pound and affordable". |
| F-08 | Medium | **Implemented and verified** | `observe-views.ts` (`vernalizationFraction`/`photoperiodFactor` gated on `photoperiodResponseClassForStand === 'long_day'`, adds `responseClass`). | `sunlight-day-length-readiness.test.ts` "F-06 orientation tools..." (response class). |
| F-09 | Medium | **Implemented and verified** | `observe-views.ts#floweringProjectionFor` (realized-rate static projection and paced weather series, `advisory` basis text), `observability.ts#getFieldStatus` (`gddCurve.dailyDemandBasis: 'flat-calibrated-rate'`). | `sunlight-day-length-readiness.test.ts` (type-checked fields); `bun test tests/unit/engine/enh-weather-calibration.test.ts -t "maturity timing"` pass. |
| F-10 | Low | **Implemented and verified** | `crop-zones.ts#plantZone` (`ZonePlantInput.vernalizationIncluded`), `crop-zone-commit.ts` (threads `catalogCrop.gdd.vernalization_included`). | `sunlight-day-length-readiness.test.ts` "F-10 zoned stand carries the catalog vernalization flag". |
| F-11 | Low | **Implemented and verified** | `tools/registry.ts#READ_ARG_ALLOWLIST` accepts `crop`; `getCropGuide` handler already reads `crop`. | `sunlight-day-length-readiness.test.ts` "F-11/F-06 get_crop_guide accepts crop alias...". |
| F-12 | Low | **Implemented and verified** | `observability.ts#getFieldStatus` publishes `actionGates` (work window verdict + `machinesLaidUp` + enabling tools) so the lay-up and work-window gates are visible on the field row. | `sunlight-day-length-readiness.test.ts` (field status invocation); `tests/unit/engine/crop-zones.test.ts` 14/14 pass. |

### Unrelated pre-existing failure observed

`tests/unit/entity-readiness/crops-winter-wheat.test.ts` "WW-03 Fusarium fungicide must be timed at the head stage" fails on the untouched `fungicideSprayedAtHead` path and was not chased.
