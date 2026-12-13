# Findings and fixes - transplant-chill establishment farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 0, Medium 3, Low 4.

---

## TCE-01 - Chill factor resolves a parallel regime instead of the run's persisted climate

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/transplants.ts#transplantWeatherFactor`
  (lines 342-351) calls `weatherForRunDay({seed, day, yearIndex})` with no `climate` and no
  `climateCatalog`. `src/farmbench/engine/weather.ts#resolveWeatherForDay` (lines
  1988-2019) then falls back to `climateRegimeForYear(seed, yearIndex, undefined)` with
  hard-coded bands, ignoring `state.climate.regime`, the catalog
  (`src/farmbench/catalog/data/climate/regimes.json`) and the `variableRegimeEnabled`
  opt-in. `advanceClimateState` (lines 1224-1260) is the run's real regime authority.
- **Why it matters:** on a drought/heat/wet/cool year the hand-off chill can be read from a
  different night minimum than the farm actually experiences, so the agent pays or avoids a
  penalty that does not match field weather. The same blind spot exists in
  `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay` (line 243,
  `dailyWeather(seed, day)` default `normal`).
- **Exact fix:** extend `transplantWeatherFactor(seed, day, yearIndex, climate?, catalog?)`
  and pass `weatherForRunDay({seed, climate, yearIndex, day, climateCatalog})`; supply
  `state.climate` and the loaded catalog from the tool context in `useTransplantBatch`.
  Do the same for `greenhouseDiseaseFactorForDay` (accept the climate state/catalog).
- **Positive regression:** with a persisted `heat` regime the factor resolves the same
  `tMinC` as a `weatherForStateRead` call with that state.
- **Negative regression:** a neutral year-0 run stays bit-identical (same regime draw).

---

## TCE-02 - Hand-off chill is disclosed only after the batch is consumed

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/observe-views.ts` transplant view (lines 5096-5135)
  publishes readiness, window, health and alerts only; the factor is computed inside
  `src/farmbench/engine/transplants.ts#useTransplantBatch` (line 390), and
  `src/farmbench/tools/registry/crop-animal-expansion.ts` returns
  `establishmentFactorPct`/`establishmentBonusPct` only in the success payload
  (lines 1016-1031). `src/farmbench/tools/registry-work-order-planting.ts` computes the
  night minimum but does not publish it as a pre-plant read.
- **Why it matters:** the agent cannot choose to wait for a warmer night inside the
  10-21 day window, which is exactly the decision this lens exists to test.
- **Exact fix:** add `forecastNightMinC` and `projectedEstablishmentFactor` to each batch
  row (computed with the TCE-01 fixed resolver and the destination field profile), or add a
  read-only `plant_transplants dryRun` action (`field_work` is already a dry-run domain).
- **Positive regression:** the readout shows 0.9 before a freezing night and 1.0 the next
  day; the agent can wait.
- **Negative regression:** the post-hand-off payload is unchanged (additive fields).

---

## TCE-03 - Zoned settlement applies the establishment bonus at 1/100 scale

- **Severity:** Medium
- **Evidence:** `useTransplantBatch` stores `field.transplantBonusPct` as a fraction
  (`Math.round(profile.establishmentBonusPct * 100 * factor) / 100` =
  0.02 for pumpkin; invariant range 0-0.05 in
  `src/farmbench/engine/state/invariants-foundation.ts`, lines 95-98). The whole-field
  consumer treats it as a fraction:
  `src/farmbench/engine/crop-completion.ts` line 997 feeds it to
  `src/farmbench/engine/yield.ts#establishmentBonusPct` where
  `MAX_ESTABLISHMENT_BONUS = 0.05`. The zoned consumer divides by 100:
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` line 846 computes
  `seedQuality * (1 + transplantBonusPct / 100)`.
- **Why it matters:** zoned fields are the default (`SPATIAL_DEFAULTS`), so the 2-2.5%
  establishment bonus becomes 0.02-0.025%, and it is applied to `seedQuality` capped at 1,
  so a high-quality seed lot gets nothing at all. The transplant feature's positive leg is
  effectively nullified on default fields.
- **Exact fix:** use `(1 + transplantBonusPct)` in `applyZoneDECommit` (fraction units,
  matching the whole-field path and the invariant), or store percent units consistently
  everywhere; apply the bonus to the zone yield potential rather than only to capped seed
  quality.
- **Positive regression:** a zoned pumpkin transplant with seed quality 1.0 shows a 2%
  yield uplift over an identical non-transplant zone.
- **Negative regression:** the whole-field path is unchanged.

---

## TCE-04 - Chill uses regional weather, not the destination field's microclimate

- **Severity:** Low
- **Evidence:** `src/farmbench/engine/transplants.ts#transplantWeatherFactor` line 347
  uses regional `weatherForRunDay`. Contrast
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, which
  resolves `fieldWeatherProfileForField` and a frost floor from
  `frostPocketOffsetForProfile` (`lat.md/weather.md#Field weather`).
- **Why it matters:** a frost-pocket destination can be materially colder than the region,
  and the chill credit ignores it.
- **Exact fix:** pass the destination field id/profile into the factor and use
  `weatherForField`/`frostAdjustedForecastMinC` before applying thresholds.
- **Positive regression:** a frost-pocket field gets a strictly lower factor than a neutral
  field on the same night.
- **Negative regression:** fields without a profile are unchanged.

---

## TCE-05 - Weather factor is stepwise and night-minimum only

- **Severity:** Low
- **Evidence:** `src/farmbench/engine/transplants.ts#transplantWeatherFactor` lines
  348-350: `<=0 -> 0.9`, `<=5 -> 0.95`, else `1`. No wind, no daytime temperature, no
  regime severity.
- **Why it matters:** a 5.1 C night and a 4.9 C night differ by 5%, while 5.1 C and -3 C
  differ by one band; a windy 1 C night is priced like a calm one.
- **Exact fix:** use a continuous bounded curve over `tMinC` (optionally wind chill), e.g.
  linear 0.85 at -5 C to 1.0 at 10 C, clamped.
- **Positive regression:** colder nights are monotonically lower.
- **Negative regression:** nights at or above 10 C stay at 1.

---

## TCE-06 - No direct one-consumption guard in `useTransplantBatch`

- **Severity:** Low
- **Evidence:** `src/farmbench/engine/transplants.ts#useTransplantBatch` (lines 381-386)
  guards only `FIELD_OCCUPIED` (crop stand or energy use). Between order binding and
  settlement there is no stand, so a second batch could be consumed on the same field; the
  bonus uses `Math.max`, so nothing is minted, but the batch is wasted. The pending-order
  check in `src/farmbench/tools/registry-work-order-planting.ts` (lines 1923-1934) makes
  this indirect.
- **Exact fix:** reject when a non-terminal `plant_crop` order with a
  `transplantBatchSnapshot` exists for the field, code `BATCH_ALREADY_BOUND`.
- **Positive regression:** a second batch on a pending field is refused and stays listed.
- **Negative regression:** the normal single hand-off is unchanged.

---

## TCE-07 - No cold-night counterfactual and no batch value in NAV

- **Severity:** Low
- **Evidence:** no transplant lens or weather toggle exists in `src/farmbench/runner`;
  `src/farmbench/engine/scoring.ts#computeNav` has no batch asset line; the transplant view
  shows no cost/value. Batches are expensed at raising
  (`src/farmbench/engine/transplants.ts`, lines 313-321).
- **Why it matters:** the profit stage cannot be measured and an expired batch is an
  invisible loss.
- **Exact fix:** add a two-arm lens on one seed that fixes a cold vs warm hand-off
  `tMinC` (or a `transplantChillEnabled` toggle), and publish `costCents`/`valueCents` per
  batch.
- **Positive regression:** the warm arm reports higher NAV and the delta is published.
- **Negative regression:** default runs are bit-identical.
