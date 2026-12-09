# Findings and fixes - 17 humidity-leaf-wetness-disease

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 2, Medium 3, Low 2**.

---

## F17-1 - Rain and dew are combined with `max`, understating wetness

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:797-801`
  (`Math.max(rainHours, dewHours)`).
- **Why it matters:** Canopy wetness hours should accumulate. A day with rain
  plus a humid night reports only the larger term, so the days that most drive
  infection are exactly the ones under-counted, weakening every downstream
  pressure, alert and settlement decision.
- **Exact fix:** Use a capped sum or a wetness-balance model, e.g.
  `min(24, rainHours + dewHours * (1 - rainHours/24))`.
- **Regression scenarios:**
  - Positive: 2 mm rain plus a 10 h dew night returns > 10 h.
  - Negative: a warm dry day still returns 0.
- Re-verified: `src/farmbench/engine/pests.ts:797-801` - `rainHours = min(24, precipMm*2.5)`, `dewHours = min(10, max(0,12-tMin)*humidity*1.5)`, returned as `Math.max(rainHours, dewHours)` (source-verified).

## F17-2 - Greenhouse observation factor is not the settlement factor

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** observation `src/farmbench/engine/observe-views.ts:2311`
  (`greenhouseDiseaseFactor`) versus settlement
  `src/farmbench/engine/agronomy.ts:1662-1669`
  (`greenhouseSettlementDiseaseFactor`, defined
  `src/farmbench/engine/greenhouse-climate.ts:265-289`).
- **Why it matters:** The agent reads one disease factor but a different one
  settles. The readout can look safe while the settled factor (which adds the
  heating-load term) is higher, so humidity-management decisions are made on
  the wrong number.
- **Exact fix:** Have the observation call
  `greenhouseSettlementDiseaseFactor` (or publish both and label them).
- **Regression scenarios:**
  - Positive: read and settle factors match for the same climate/day.
  - Negative: a vented low-degree-hour day remains factor 1.
- Re-verified: observation calls `greenhouseDiseaseFactor` (`observe-views.ts:2311-2314`); settlement passes `greenhouseSettlementDiseaseFactor` into `fieldPestQuality` (`agronomy.ts:1662-1669`), which adds the heating-load term (`greenhouse-climate.ts:265-289`) (source-verified).

## F17-3 (Medium) [CORRECTED] - Forecast alerts bypass the single profile authority

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/observe-alerts.ts:1916-1942`
- **Why it matters:** It loops over every `PEST_PROFILES` entry for the crop
  and keeps the max pressure, ignoring `profileForCropState` and its
  provisional/susceptible-stage filters. It can alert on a profile settlement
  would never select, contradicting
  `lat.md/precision-agronomy.md#Pest pressure`.
- **Correction (enhancement pass):** the alert does apply the crop and
  susceptible-stage filters inline (`observe-alerts.ts:1917-1924`), so
  "stage-inappropriate" is wrong. The real bypass is that it includes
  `provisional` profiles, which `profileForCropState` excludes by default
  (`pests.ts:544-546`), and it picks the maximum pressure rather than the one
  profile the authority would select (`pests.ts:535-560`). The finding stands
  at Medium for the provisional-profile path.
- **Exact fix:** Select the profile with `profileForCropState` and compute one
  forecast pressure.
- **Regression scenarios:**
  - Positive: an out-of-stage or provisional profile never produces an alert.
  - Negative: an in-stage disease profile still alerts.

## F17-4 - Scouting alerts use one scalar for all guilds

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:665-677`
- **Why it matters:** `pestScoutingAccumulatedPressure` feeds the same value to
  weeds, insects and disease, so a weed scouting record can raise a disease
  treatment alert. The agent then sprays the wrong guild.
- **Exact fix:** Tag scouting records with their focus/guild and pass only the
  matching component.
- **Regression scenarios:**
  - Positive: a weed-only record raises no disease alert.
  - Negative: a disease record still raises a spray alert.
- Re-verified: `src/farmbench/engine/pests.ts:665-677` - `pressure = pestScoutingAccumulatedPressure(history)` is passed as `weeds: pressure, insects: pressure, disease: pressure` (source-verified).

## F17-5 - Settlement disease growth is weather-blind; wetness enters only as an overlay

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/agronomy.ts:1593-1602`
  (`pestPressureComponents` called with no `weather`) versus the overlay at
  `:1610-1613` and `:1669`.
- **Why it matters:** Two mechanisms decide disease in the same settlement: the
  weather-blind pressure components and the separately computed
  `infectionPressure`. They can disagree, and the weather-aware path only
  affects profile selection and a bounded multiplier.
- **Exact fix:** Pass `weather` into the settlement `pestPressureComponents`
  call so one path decides disease growth.
- **Regression scenarios:**
  - Positive: a wet day settles higher disease than a dry day at equal GDD.
  - Negative: non-disease guilds are unchanged.
- Re-verified: `src/farmbench/engine/agronomy.ts:1593-1602` calls `pestPressureComponents(seed, day, fieldId, cropId, plantedDays)` with no `weather`, though the signature accepts `options.weather` (`:881-890`); the separate overlay is at `:1610-1613` and `:1669` (source-verified).

## F17-6 - Canopy susceptibility is never supplied

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:896` (default 1) and the
  call site `src/farmbench/engine/crop-zones.ts:1648-1657`.
- **Why it matters:** The stage-susceptibility term exists in the signature but
  is always 1, so a susceptible flowering canopy is not distinguished from a
  resistant one.
- **Exact fix:** Derive canopy susceptibility from the profile/stage and pass
  it in.
- **Regression scenarios:**
  - Positive: a susceptible stage settles higher than a resistant one.
  - Negative: the default path is unchanged when no profile exists.
- Re-verified: `src/farmbench/engine/pests.ts:896` defaults canopy susceptibility to 1; the `diseaseInfectionPressure` call at `crop-zones.ts:1648-1657` passes no `canopySusceptibility` (source-verified).

## F17-7 - Humidity model ignores wind and floors at 30%

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/weather.ts:488-497`; the neutral
  fallback in the drydown path at
  `src/farmbench/engine/harvest-moisture.ts:354`.
- **Why it matters:** Humidity is a function of temperature, rain and noise
  only; the clamp floor of 30 keeps dew accumulating on windy dry days, and the
  drydown path passes neutral humidity with no weather, inventing dew from
  temperature alone.
- **Exact fix:** Include wind/VPD in the humidity model, lower the floor, and
  pass real humidity into the harvest-moisture path.
- **Regression scenarios:**
  - Positive: a windy day dries faster than a calm day at equal temperature.
  - Negative: a rainy day is still more humid than a dry one.

## Enhancement pass summary

- `F17-1` - Confirmed (High). Re-derived at `pests.ts:797-801`.
- `F17-2` - Confirmed (High). Re-derived at `observe-views.ts:2311-2314`, `agronomy.ts:1662-1669`, `greenhouse-climate.ts:265-289`.
- `F17-3` - Corrected (Medium): stage filtering IS applied; the valid bypass is provisional profiles plus max-pressure selection.
- `F17-4` - Confirmed (Medium). Re-derived at `pests.ts:665-677`.
- `F17-5` - Confirmed (Medium). Re-derived at `agronomy.ts:1593-1602`; the proposed fix is valid because `pestPressureComponents` already accepts `options.weather` (`:881-890`).
- `F17-6` - Confirmed (Low). Re-derived at `pests.ts:896`, `crop-zones.ts:1648-1657`.
- `F17-7` - Confirmed (Low). Re-derived at `weather.ts:488-497`, `harvest-moisture.ts:341-356`.
- Proposed fixes: all valid as written after the `F17-3` correction; `F17-1` and `F17-7` touch the same wetness/humidity inputs and should land together. No collision with another assigned report in this batch.
- Runtime: not re-probed (no dispatcher probe authorized).
- Counts: **6 confirmed, 1 corrected, 0 invalidated, 0 new**.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F17-1 | High | OPEN | `src/farmbench/engine/pests.ts:797-801` still returns `Math.max(rainHours, dewHours)` instead of accumulating wetness; no register fix. |
| F17-2 | High | OPEN | Observation still publishes `greenhouseDiseaseFactor` (`src/farmbench/engine/observe-views.ts:2311-2314`) while settlement uses `greenhouseSettlementDiseaseFactor` (`agronomy.ts:1677-1679`); no register fix. |
| F17-3 | Medium | OPEN | The forecast alert still scans every `PEST_PROFILES` entry (`src/farmbench/engine/observe-alerts.ts:1916-1942`), including provisional profiles that `profileForCropState` excludes (`pests.ts:544-546`; `lat.md/precision-agronomy.md:51` names it the single authority); no register fix. |
| F17-4 | Medium | OPEN | `src/farmbench/engine/pests.ts:665-677` still feeds one scouting scalar to weeds, insects and disease; no register fix. |
| F17-5 | Medium | OPEN | `src/farmbench/engine/agronomy.ts:1611-1617` still calls `pestPressureComponents` without `weather` although the signature accepts it (`:896-899`); no register fix. |
| F17-6 | Low | OPEN | `src/farmbench/engine/pests.ts:896` still defaults canopy susceptibility to 1, and `crop-zones.ts:1745-1755` passes none; no register fix. |
| F17-7 | Low | OPEN | `src/farmbench/engine/weather.ts:488-497` still ignores wind and floors humidity at 30, and `harvest-moisture.ts:353-356` still falls back to neutral; no register fix. |
<!-- closure-pass:end -->
