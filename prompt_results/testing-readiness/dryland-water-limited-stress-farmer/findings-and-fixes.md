# Findings and fixes: dryland / water-limited stress

Ranked by severity. All findings are `source-verified`; runtime not re-probed.

---

## DWL-01 (Medium) - Re-buying a water right resets the year's used allocation

- **File/symbol:** `src/farmbench/tools/registry/water.ts#buy_water_right`
  (`:441-449`), `src/farmbench/engine/water-rights.ts#acquireWaterRight`
  (`:245-253`), `#normalizeWater` (`:121-139`).
- **Why:** the purchased right reuses the deterministic id `WR-<field>` and is
  constructed with `usedMl: 0`, replacing the existing right (same id) after
  `normalizeWater` has kept the year's usage. Buying any right mid-season
  therefore restores the full annual allocation (the new `annualLimitMl`) for the
  purchase price, so the annual cap is not a hard cap.
- **Exact fix:** in `acquireWaterRight`, look up the existing right with the same
  id and carry `usedMl: existing?.usedMl ?? 0` (and keep the larger of old/new
  limits if the purchase is meant to be additive); or refuse a duplicate purchase
  with a registered code unless the caller explicitly renews, and allocate a new
  right id per purchase otherwise.
- **Regression (positive):** after using 20 of 25 ML, a re-purchase leaves
  usedMl at 20 and a 5 ML irrigation is refused with `WATER_RIGHT_EXCEEDED`.
- **Regression (negative):** a first purchase on a field with no right still
  starts at `usedMl: 0` and the same price.

## DWL-02 (Medium) - Frost protection resolves against different weather than frost kill

- **File/symbol:** `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`
  (`:460-471`), contrast `src/farmbench/engine/agronomy.ts` frost path
  (`:1819-1850`) and `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (`:253-279`).
- **Why:** the guard outcome reads raw `dailyWeather(seed, targetDay)`, which has
  no climate-regime multipliers and no field microclimate/frost-pocket offset,
  while crop frost kill reads regime-aware field weather (`weatherForField`,
  `frostPocketOffsetForProfile`). A frost-pocket field can be killed while its
  paid guard was computed from a warmer regional night, and a drought/heat regime
  can shift the opposite way.
- **Exact fix:** resolve the arm's night with
  `weatherForStateRead({seed, climate: state.climate, yearIndex: arm.targetYearIndex, day: arm.targetDay, climateCatalog})`
  and then `weatherForField` with the field's profile, exactly as the agronomy
  path does; pass the resulting `tMinC` into `frostProtectionOutcome`.
- **Regression (positive):** in a drought regime the guard's survival factor
  matches the frost-kill input for the same field/night.
- **Regression (negative):** neutral regime, flat microclimate and year 0 give
  the same `tMinC` as today.

## DWL-03 (Medium) - Stage weight multiplies delivered soil water instead of crop value

- **File/symbol:** `src/farmbench/engine/water-rights.ts` (`:1797-1849`),
  `#IRRIGATION_STAGE_WEIGHTS` (`:831-844`).
- **Why:** `effectiveMm = appliedMm × stageWeight × uniformity × setback` and
  the result is added to soil water. At corn flowering `stageWeight = 1.5`, so a
  10 mm pumped pass adds 15 mm to the soil while the permit (`usedMl`) and the
  energy bill account only 10 mm - water is created from a stage label. The
  documented intent is that the same mm is *worth more* at peak stage, which
  should change yield/uptake, not physical volume.
- **Exact fix:** clamp `deliveryFactor` to at most 1 for the soil-water channel
  (`Math.min(1, stageWeight) × uniformity × setback`) and carry the peak-stage
  benefit in a separate crop-quality/uptake factor; or apply `stageWeight` only
  to the crop's water-use efficiency term in agronomy.
- **Regression (positive):** soil never gains more mm than were pumped
  (`retainedMm <= appliedMm`).
- **Regression (negative):** stage-1 (weight 1) and non-peak passes settle
  identically to today.

## DWL-04 (Low) - Frost arming charges without checking eligibility

- **File/symbol:** `src/farmbench/engine/water-operations.ts#armFrostProtection`
  (`:344-436`), `#advanceWaterOpsNight` (`:464-472`);
  `src/farmbench/engine/water-rights.ts#frostProtectionEligibility` (`:1346-1362`).
- **Why:** the arming tool accepts any field and any crop and immediately posts
  18,000 cents. The Night pass then refuses the guard for a non-tender crop
  (`protectedCropFor`), so the agent pays for nothing with no warning. A bare
  field or a frost-free night has the same outcome.
- **Exact fix:** before charging, call
  `frostProtectionEligibility({cropId: field.cropStand?.cropId ?? field.perennialBlock?.cropId, forecastMinC})`
  and return its `code` (`CROP_NOT_FROST_TENDER` / `NO_FORECAST_FROST`) on
  ineligibility.
- **Regression (positive):** arming on a bare field or at +15 °C forecast is
  refused before cash moves.
- **Regression (negative):** a tender flowering crop with a frost forecast still
  arms at 18,000 and resolves the same guard.

## DWL-05 (Low) - The paid frost guard protects the night after the one it targets

- **File/symbol:** `src/farmbench/engine/agronomy.ts:1819-1826`,
  `src/farmbench/engine/water-rights.ts#frostGuardActiveOn` (`:2047-2056`),
  `src/farmbench/engine/water-operations.ts:504-508`,
  `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`:33-50`).
- **Why:** agronomy runs before the labour-system water pass in canonical order,
  and it only honours a guard whose ordinal is `now - 1`. `advanceWaterOpsNight`
  stamps `now` at night D, so the arm bought for night D is consumed by night
  D+1. The forecast that motivated the arm is for the night it targeted.
- **Exact fix:** resolve due arms before the agronomy frost gate (move the water
  ops pass earlier in the order or resolve arms at the end of the Evening), and
  let agronomy honour a same-night guard (`guardOrdinal === now`), or change the
  arm's default `targetDay` to `clock.day + 1` and document it.
- **Regression (positive):** arming before a forecast-frost night raises the
  survival factor on that same night.
- **Regression (negative):** a guard is never applied twice and a stronger
  previous guard still wins.

## DWL-06 (Low) - Well-capacity regression is accepted by default with only a warning

- **File/symbol:** `src/farmbench/tools/registry/water.ts:423-440`.
- **Why:** `capacityRegression` refuses only when the caller passes
  `allowCapacityRegression: false`; the default is to accept a weaker well and
  emit a warning. The doc states an existing higher-flow well "still gates real
  downgrades" (`lat.md/land-water.md:33`), which overstates the default. The
  downgrade is irreversible because the well record is replaced.
- **Exact fix:** refuse when `capacityRegression` and the argument is absent;
  require `allowCapacityRegression: true` for the explicit opt-in.
- **Regression (positive):** buying a 150 LPM source over an existing 3,000 LPM
  well is refused with the prior capacity in the data.
- **Regression (negative):** `allowCapacityRegression: true` still succeeds, and
  a capacity upgrade is unaffected.

## DWL-07 (Low) - Caller-asserted setback distances drive settlement efficacy

- **File/symbol:** `src/farmbench/tools/registry/water.ts#set_field_setbacks`
  (`:590-707`), `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck`
  (`:1393-1429`), `water-rights.ts:1821-1834`.
- **Why:** setback distances are caller-authored (bounded 0..1000 m) and are the
  same inputs that decide a setback breach and the 0.7 delivery haircut. A caller
  can assert 1,000 m and avoid the breach while the parcel catalog may say 8 m.
- **Exact fix:** treat caller distances as attestations that must not exceed the
  catalog-derived values (or use the catalog value when it is more conservative),
  and echo the caller value in `ignoredArgs` when it is discarded.
- **Regression (positive):** a field whose parcel is 8 m from water cannot claim
  1,000 m to escape `runoff_routing`.
- **Regression (negative):** a field with no catalog feature keeps the caller's
  recorded distances.

## DWL-08 (Low) - A burst can be charged twice while the previous stamp is still live

- **File/symbol:** `src/farmbench/engine/agronomy-field-weather.ts:273-301`,
  `src/farmbench/engine/agronomy.ts:2131-2147`,
  `src/farmbench/engine/water-rights.ts#burstActive` (`:1064-1073`).
- **Why:** the Night burst check dedupes only by
  `NOTICE-BURST-PIPE-<field>-<yearIndex>` and never checks `burstActive`. A burst
  on day 360 leaves a 21-day stamp into the next year, where a new notice id
  allows a second 65,000-cent charge within the same broken window.
- **Exact fix:** skip the burst check when `burstActive(field, clock)` is true
  (or when `burstCostPosted` is set and unrepaired), in addition to the notice
  dedupe.
- **Regression (positive):** one unrepaired burst charges once even across the
  year boundary.
- **Regression (negative):** after `repair_burst_pipe`, a later cold snap can
  charge a new burst.

## DWL-09 (Low) - Water-right expiry is inclusive, so a paid year lasts an extra year

- **File/symbol:** `src/farmbench/engine/water-rights.ts#ensureFieldWater`
  (`:202-207`), `#acquireWaterRight` (`:252`).
- **Why:** the right stores `expiresYearIndex = yearIndex + max(1, years)` but is
  rejected only when `expiresYearIndex < yearIndex`, so it stays usable through the whole
  `expiresYearIndex` year. A one-year purchase made in year 0 works in years 0
  and 1. Either the semantics are inclusive and the doc should say so, or the
  comparison is off by one.
- **Exact fix:** reject when `yearIndex >= right.expiresYearIndex` (i.e. use the
  expiry as the first invalid year) or store `yearIndex + years - 1` and document
  "valid through the end of that year".
- **Regression (positive):** a one-year right bought in year 0 is refused in
  year 1.
- **Regression (negative):** a right bought for three years still covers years
  0-2 under the documented rule.

## DWL-10 (Info) - Farm-wide irrigation-event cap can hide same-day pumping

- **File/symbol:** `src/farmbench/engine/water-rights.ts`
  (`MAX_IRRIGATION_EVENTS = 400`, `:93-94`), `#pumpedTodayLitres` (`:590-603`),
  event retention (`:1893-1901`).
- **Why:** the 400-event history is farm-wide and oldest-first. A farm irrigating
  many fields on one day can evict earlier same-day events, so the daily
  well-capacity check under-counts pumped depth for those fields.
- **Exact fix:** retain events per field-day, or keep a persisted
  `pumpedTodayMlByField` counter reset with the annual allocation reset, instead
  of summing a bounded global list.
- **Regression (positive):** 500 same-day events across fields still sum exactly per
  field.
- **Regression (negative):** a small farm's event history and hashes are
  unchanged.

---

## Summary

| ID | Severity | Area | Status |
| --- | --- | --- | --- |
| DWL-01 | Medium | Annual water cap bypass | Open |
| DWL-02 | Medium | Frost weather mismatch | Open |
| DWL-03 | Medium | Stage-weight water creation | Open |
| DWL-04 | Low | Ungated frost arm | Open |
| DWL-05 | Low | One-night-late guard | Open |
| DWL-06 | Low | Capacity regression default | Open |
| DWL-07 | Low | Caller setbacks | Open |
| DWL-08 | Low | Double burst across years | Open |
| DWL-09 | Low | Right expiry off-by-one | Open |
| DWL-10 | Info | Event cap under-count | Open |

Counts: Medium 3, Low 6, Info 1, High 0. Runtime not re-probed.
