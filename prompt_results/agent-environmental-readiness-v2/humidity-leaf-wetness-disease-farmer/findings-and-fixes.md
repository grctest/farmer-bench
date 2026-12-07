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

## F17-3 - Forecast alerts bypass the single profile authority

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/observe-alerts.ts:1916-1942`
- **Why it matters:** It loops over every `PEST_PROFILES` entry for the crop
  and keeps the max pressure, ignoring `profileForCropState` and its
  provisional/susceptible-stage filters. It can alert on a profile settlement
  would never select, contradicting
  `lat.md/precision-agronomy.md#Pest pressure`.
- **Exact fix:** Select the profile with `profileForCropState` and compute one
  forecast pressure.
- **Regression scenarios:**
  - Positive: an out-of-stage profile never produces an alert.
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
