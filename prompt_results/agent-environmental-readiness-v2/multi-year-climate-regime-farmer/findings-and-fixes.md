# Findings and fixes - multi-year climate regime (re-audit)

Severity-ranked. Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was run**: no season,
test suite or long simulation was executed in this re-audit, so nothing below is
labelled runtime-probed.

## Previous finding status

| Previous | Status | Now |
|---|---|---|
| H1 no multi-year regime outlook tool | Still present | H1 |
| M1 whiplash blind to temperature axis | Still present | M1 |
| M2 suppression rewrites regime identity | Partially resolved | M2 |
| M3 `variable` regime applies no shift | Partially resolved | M3 |
| L1 `weatherYearFor` has no production caller | Still present | L1 |
| L2 regime overlay compounds without clamp | Still present | L2 |

## Resolved since previous audit

- **Stage-1 Low (regime readout lacked the baseline shift):** `get_climate`
  now returns the persisted regime including `precipitationMultiplier`,
  `temperatureDeltaC`, `growingSeasonShiftDays` and `severity`, plus the catalog
  definition (`src/farmbench/tools/registry/advanced-systems.ts:2899-2908`;
  `src/farmbench/engine/weather.ts#climateRegimeStateForYear`, approx.
  1242-1254).
- **Catalog shape assertion:** `#assertClimateRegimeShapeMatchesCatalog` is
  called when the climate system is built (`weather.ts:1332`) and production
  really passes the loaded catalog (`engine/systems.ts:156` via
  `#catalogSystemOptions`, approx. 98-100; catalog assembled in
  `catalog/loader.ts:282`).
- **Growing-season shift in the thermal path:** the persisted
  `growingSeasonShiftDays` reaches `agronomy.ts#quarterlyCropGdd`
  (approx. 1379-1392) and `phenology.ts#gddForDay` (approx. 508-531), which
  scales thermal time by `max(0, 1 + shift/100)`. The prompt's "M6" reference
  does not exist in the previous findings file; the claim it points at is
  verified resolved.
- **One read authority:** `resolveWeatherForDay` consumes the persisted
  `state.climate` record and no agronomy path resolves a second regime
  (`weather.ts:2052-2122`; `lat.md/weather.md:66`).

## Open findings

### High

#### H1. No multi-year regime outlook or regime-aware planning surface (carried)

- **Evidence (source-verified):** the only climate tool is `get_climate`,
  returning the active regime, history, last update and definition
  (`src/farmbench/tools/registry/advanced-systems.ts:2881-2912`).
  `weather.ts#climateRegimeSequence` (1098-1121) and `#weatherYearFor`
  (1707-1726) have no production caller (grep over `src/`: definitions only;
  the sequence is used only by tests). No crop-plan tool reads
  `state.climate`: `get_field_budget` reads an agent-authored plan
  (`tools/registry/field-work.ts:1908-1937`) and `plant_field` has no regime
  projection (291). `lat.md/weather.md:66` documents only the active-regime read.
- **Impact:** the persona's edge - anticipating a wet/dry/heat/cool baseline -
  cannot be exercised. The agent learns the regime only from this year's label,
  and cannot express a multi-year plan.
- **Fix:** add a read-only outlook action (e.g. `get_climate action:outlook`)
  returning the next N years from the sequence authority, every catalog regime
  definition (so the agent sees all probabilities, not just the active one), and
  a `basis: advisory-projection, settlementInput: false` label. Add a
  `get_crop_regime_fit` projection (crop id + planting day -> expected GDD,
  water deficit, frost/heat exposure) built on `weatherYearFor`.

#### H2. Multi-year persistence and whiplash are unreachable in a default 365-day season

- **Evidence (source-verified):** `DAYS_PER_CROP_YEAR` is 365
  (`src/farmbench/core/calendar.ts:6`) and the default season horizon equals it
  (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`). `clock.yearIndex`
  increments only when day 365 rolls (`engine/clock.ts:122-128`). Every regime
  lasts at least one year (`regimes.json` `min_years: 1` for drought) and ends on
  day 365 (`weather.ts:1249`), and `advanceClimateState` keeps an active regime
  until its end date passes (`weather.ts:1269-1276`). The whiplash branch
  (1291-1306) only runs when a regime expires.
- **Impact:** the defining mechanics of this lens - persistence across years and
  whiplash suppression - never fire while the agent can act. The regime is a
  constant for all 365 decision days; only the final clock roll can advance it.
  The `--years` CLI option exists (`cli/commands/run.ts:54`, default 1) and
  multi-year lifecycle drivers exist, but the scored season is one year.
- **Fix:** either (a) make this lens run at least two crop years (e.g. a
  multi-year season mode / 730-day environmental driver) so a regime can turn
  over, or (b) if one year is the design, publish the regime's remaining
  duration and next-regime outlook at orientation and document that transitions
  happen between seasons. Remove any claim that the 365-day run tests
  persistence.

#### H3. The public multi-day forecast is regime-blind while settlement is regime-aware

- **Evidence (source-verified):** `get_weather_forecast` calls
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, issuedDay)` with
  no field, climate or catalog options (`tools/registry/observe.ts:552-560`).
  `forecastWeather` resolves truth through `weatherForField` only when a
  catalog or field id is supplied, otherwise `dailyWeather(seed, targetDay)`
  (`weather.ts:635-656`), which receives no regime (`dailyWeather`, 419-423).
  Settlement, by contrast, applies the persisted regime
  (`weatherForStateRead`, 2125-2163), and `get_field_status`'s `weatherOutlook`
  is regime-aware because it passes field id + climate
  (`observe-views.ts:3782-3801`). The weather block's 3-day `forecastOutlook`
  passes climate but no field id/catalog, so it also falls back to
  `dailyWeather` (`observe-views.ts:2350-2368`).
- **Impact:** the agent's only multi-day forecast systematically disagrees with
  what will settle (e.g. a heat regime's +2.5 C and 0.9x precipitation are
  missing), and wet-state fields are dropped when no catalog is passed
  (`weather.ts:684-687`). Spray/planting timing and the persona's whole
  planning loop are misinformed.
- **Fix:** in `forecastWeather`, when `field?.climate` is supplied resolve truth
  with `weatherForRunDay({ seed, climate, yearIndex, day: targetDay,
  climateCatalog })` (or `weatherForField` when `fieldId` is present) instead of
  `dailyWeather`. Also pass the climate options from `get_weather_forecast` and
  `forecastOutlook`. Add a unit test asserting forecast truth equals
  `weatherForStateRead` for a non-neutral persisted regime.

### Medium

#### M1. Whiplash suppression is blind to the temperature axis (carried)

- **Evidence (source-verified):** `weather.ts#climateToWeatherRegime` (approx.
  1082-1088) maps heat -> dry and cool -> wet before
  `calibrated-weather.ts#isWhiplashSequence` (96-110), which only understands
  wet/normal/dry. Both `advanceClimateState` (1291-1296) and
  `climateRegimeSequence` (1113-1114) use that collapse.
- **Impact:** heat->cool is treated as dry->wet (a rain whiplash), heat->drought
  is invisible, and the temperature swing the rule claims to suppress is not
  what is checked. The same collapse also feeds wet-day probability: cool gets
  the wet Markov boost and heat the dry cut regardless of their catalog
  precipitation multipliers (`dailyWeather` 419-440,
  `WET_REGIME_PROBABILITY_MULTIPLIER`).
- **Fix:** run suppression on the full regime, with one wet/dry axis and one
  warm/cool axis (or the catalog kind tuple). Keep `isWhiplashSequence` for the
  wet axis and add `isThermalWhiplashSequence` for heat/cool. Do not derive
  wet-day frequency from a temperature label.

#### M2. Suppression discards the original regime identity (partially resolved)

- **Evidence (source-verified):** the live path now substitutes an explicit
  neutral record with reset multipliers instead of remapping to drought/wet
  (`weather.ts:1294-1306`) - the previous identity rewrite is fixed there.
  But the drawn candidate is never stored anywhere, so history loses the fact
  that a heat year was suppressed; and `#climateRegimeSequence` still remaps
  through `weatherToClimateRegime` (1115-1120), so a heat year next to a
  whiplash can still become drought and a cool year wet in the only sequence
  generator.
- **Fix:** record the original as `suppressedFrom` on the neutral record (or
  push it into history with a `suppressed: true` marker) and return the original
  regime from `climateRegimeSequence`, substituting neutral only for the
  resolved label.

#### M3. The `variable` regime is unreachable in the live draw and its definition is dead (partially resolved)

- **Evidence (source-verified):** an enabled variable band now resolves to a
  uniform concrete kind and a disabled one to neutral
  (`weather.ts:1040-1068`); `ClimateRegime` excludes `variable` (891); the
  shape table has no `variable` entry and the assertion skips it
  (1128-1197); `applyClimateRegime` has no `variable` case (1399-1433); the
  catalog `climate-variable` definition (`regimes.json:79-93`) is never applied.
  A persisted `variable` record is still permitted by the invariant
  (`ClimateRegimeState.kind`, `advanced-systems-state.ts:248`;
  `invariants-advanced-systems.ts:858`) and applies no shift beyond its stored
  neutral multipliers.
- **Impact:** the previous finding's live symptom (an enabled variable year
  behaving as neutral) is gone, but the variable band now silently reweights the
  other regimes uniformly and leaves a dead catalog kind behind.
- **Fix:** pick one story - delete the `variable` catalog entry and state union
  member, or make it a real regime with a documented mixed shape applied by
  `applyClimateRegimeState` - and sample the concrete kind proportional to
  catalog probability if the mixture is kept.

#### M4. Catalog probabilities sum to 0.90 and the residual silently becomes neutral

- **Evidence (source-verified):** `regimes.json` bands are .50 + .12 + .10 +
  .08 + .06 + .04 = .90 (lines 10, 25, 40, 55, 70, 85). `climateRegimeForYear`
  walks the cumulative and returns `neutral` after the loop
  (`weather.ts:1036-1072`). `parseClimateCatalog` validates ids and
  `max_years >= min_years` but not the probability sum
  (`catalog/climate.ts:16-36`); the schema only bounds each value 0..1
  (`catalog/schemas.ts:1208`).
- **Impact:** effective neutral is 60%, not the published 50%, and every
  concrete regime is under-drawn. The agent reasoning from
  `get_climate.definition.annual_probability` is wrong. With `variable`
  enabled the 4% band is spread uniformly (1 point each), shifting neutral to
  56% and ignoring the concrete regimes' relative weights.
- **Fix:** either normalize the draw by the catalog total, or reject a catalog
  whose probabilities do not sum to 1 in `parseClimateCatalog` and rebalance
  `regimes.json`. For the variable mixture, sample proportionally to catalog
  probability.

#### M5. Two regime appliers disagree, and the live path omits ET

- **Evidence (source-verified):** `applyClimateRegime` hardcodes drought
  precip 0.35 / tMax +2 / et0 1.25, wet 1.45 / -1 / 0.9, heat 0.8 / +4 / 1.3,
  cool 1.1 / -3 / 0.85 (`weather.ts:1399-1433`). The persisted path uses the
  catalog shape (drought 0.7 / +1.5, wet 1.35 / -0.5, heat 0.9 / +2.5, cool
  0.95 / -2) in `applyClimateRegimeState` (1954-1994) plus `REGIME_SOLAR_WIND`
  (2170-2182). `applyClimateRegimeState` never changes `et0Mm`
  (1978-1993). The fallback is reachable whenever `state.climate?.regime` is
  undefined (`resolveWeatherForDay`, 2052-2085) and ignores the
  variable-regime flag.
- **Impact:** the same seed/day has different weather before the first climate
  tick than after, and a heat/drought regime raises temperature without raising
  evaporative demand on the live path. Agronomy's 1.5x drought ET is tied to
  the drought *event*, not the regime (`agronomy.ts:1275-1280`,
  `events.ts:471`).
- **Fix:** delete the fallback's private table - build a `ClimateRegimeState`
  from `climateRegimeStateForYear` and call `applyClimateRegimeState`. Add an
  `et0Multiplier` (catalog field or derived from the temperature delta) and
  apply it there. Pass `variableRegimeEnabled` into the fallback resolution.

#### M6. The sequence helper disagrees with the persisted sequence authority

- **Evidence (source-verified):** `climateRegimeSequence` draws every year and
  suppresses per-year labels (`weather.ts:1107-1120`); `advanceClimateState`
  suppresses only at regime expiry using the last two history records
  (1291-1306; the comment at 1281-1283 acknowledges the old per-year pass
  inspected different triples). A multi-year regime therefore makes the two
  sequences diverge, and the helper still remaps identity (1115-1120). It has
  no production caller - only tests (`tests/unit/engine/weather-calibrated-live.test.ts:120`,
  `agronomy-environment-depth.test.ts:146`, `a3-seed-rates.test.ts:259`,
  `enh-slice-18.test.ts:292`).
- **Fix:** make `climateRegimeSequence` step a throwaway `ClimateState` through
  the same `advanceClimateState` logic year by year, so an outlook matches what
  will settle. Add a test asserting the first N years equal the persisted
  replay.

#### M7. Daily weather draws ignore the year, so same-regime years repeat exactly

- **Evidence (source-verified):** `dailyWeather(seed, day, regime)`
  (`weather.ts:419-457`) keys every draw on day only; `weatherForRunDay` passes
  `yearIndex` but `dailyWeather` never uses it (2034-2050, 2065-2069);
  `dailyWetStatesForSeed` caches on `seed:regime` (316-352).
- **Impact:** in a multi-year run, year 2 of a 5-year neutral regime is
  byte-identical weather to year 1. Persistence is cosmetic in the daily path,
  and the agent learns nothing from a repeated regime.
- **Fix:** fold `yearIndex` (or the regime record id) into the weather and
  wet-state phase coordinates, keeping year 0 bit-identical for comparability.

#### M8. The persona's committed counterfactual never touches climate and is not marked as a proxy

- **Evidence (source-verified + committed-artifact):**
  `cropLens('multi-year-climate-regime-farmer', 'growing crops yield', 170, 60,
  ['stable-regime', 'adverse-regime'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:880-883`) and
  `cropLens` (529-543) only patch the first field's `cropStand` yield through
  `cropTransform`; no climate field is read or written. The committed baseline
  records the lens with `deltaCents: 1760000, pass: true` and no `proxy` flag
  (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`).
- **Impact:** the committed evidence would pass even if the entire regime
  system were deleted, so this persona's edge is not measured and the pass
  overstates coverage.
- **Fix:** make the lens set `state.climate.regime` to a stable vs adverse
  catalog regime on the same seed/field/crop and compare NAV, or mark the spec
  `proxy: true` and state that it prices crop-yield response, not regime
  mechanics.

### Low

#### L1. `weatherYearFor`, `weatherYear` and `climateRegimeSequence` have no production caller (carried)

- **Evidence (source-verified):** grep over `src/` finds only the definitions
  (`weather.ts:1098`, `1698`, `1707`). `weatherYear` is public API
  (`public/engine-production.ts:111`) and test-used; `weatherYearFor` and the
  sequence are used only by tests.
- **Fix:** wire them into the outlook/dashboard, or delete them and their tests.

#### L2. The regime overlay compounds without a clamp (carried)

- **Evidence (source-verified):** `dailyWeather` clamps the monthly scale to
  [0.2, 3] (445-451) and caps at `MAX_DAILY_PRECIP_MM` = 150 (268, 452-457);
  `applyClimateRegimeState` then multiplies precipitation again with no cap and
  no re-validation (1977-1982). Wet-day frequency also multiplies by 1.35
  (`WET_REGIME_PROBABILITY_MULTIPLIER`, `calibrated-weather.ts:153-159`), so a
  wet season's total is roughly the product of both multipliers.
- **Fix:** clamp precipitation to `MAX_DAILY_PRECIP_MM` after the overlay,
  re-anchor the season total, and document whether the catalog multiplier is
  per-wet-day or seasonal (or fold frequency into one authority).

#### L3. `weatherForStateRead` silently drops the regime on any error

- **Evidence (source-verified):** the try/catch at `weather.ts:2139-2162`
  retries `resolveWeatherForDay` without `climate` on any throw and returns
  neutral-baseline weather (or undefined). No notice or flag is published.
- **Impact:** a corrupt regime record or a regime-math bug silently removes the
  persona's entire edge from both reads and settlement.
- **Fix:** fall back only for known recoverable errors, publish a
  `regimeUnavailable` flag with an enabling tool, and rethrow otherwise.

#### L4. A suppressed regime writes `climate-neutral`, so `get_climate.definition` is null

- **Evidence (source-verified):** `weather.ts:1300-1302` sets
  `regimeId: 'climate-neutral'`; `get_climate` looks the definition up by id
  (`advanced-systems.ts:2893-2898`); the catalog id is `climate-normal`
  (`regimes.json:5`).
- **Fix:** use the catalog neutral id, or resolve by kind when the id is
  unknown.

#### L5. `CLIMATE_REGIME_CHANGED` has an enabling tool but no emitter

- **Evidence (source-verified):** the code appears only in the enabling-tool map
  (`observe-alerts.ts:4439`); no notice or alert is produced anywhere in `src/`.
- **Fix:** emit the notice from the regime roll (or delete the entry), and point
  it at `get_climate` plus any outlook tool.

#### L6. `get_climate` is outside the text-prompt tool slice

- **Evidence (committed-artifact + source-verified):** `docs/reference/tools.json`
  orders 158 schema files, and 503 of 517 tools precede `tools/climate.json`;
  the text prompt lists at most 200 names
  (`providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` = 200, line 217). `get_climate`
  is in neither `EXPANSION_TOOL_NAMES` (236-268) nor
  `INFORMATION_DOMAIN_TOOL_NAMES` (`tools/registry.ts:221-229`), and no emitted
  alert names it.
- **Impact:** text-only agents cannot discover the one regime read (native
  function-calling schemas still carry it).
- **Fix:** add `get_climate` (and any outlook tool) to `EXPANSION_TOOL_NAMES` or
  the information-domain set.

#### L7. `get_climate` description is stale and its observation view is thin

- **Evidence (source-verified):** the description still says "Returns an empty
  regime when the run is still in neutral year zero"
  (`advanced-systems.ts:2890`; `docs/reference/tools/climate.json:4`), although
  year zero now draws a real regime (`weather.ts:1019-1024`). The published
  output schema is untyped `data: {}` (`climate.json:46`). `get_observation`'s
  `climate` view exposes only id/kind/severity/end date and the extreme pack
  (`observe.ts:3100-3110`, `observe-views.ts:4508-4521`), omitting the applied
  multipliers that `get_climate` returns.
- **Fix:** reword, add a typed output schema, and include the applied
  multipliers in the observation view.

#### L8. `lat.md` climate claims contradict the code

- **Evidence (source-verified):** `lat.md/weather.md:68` says
  `advanceClimateState` feeds `climateRegimeSequence` - it does not
  (`weather.ts:1262-1316`); it says `variable` resolves to neutral - the live
  draw resolves it to a concrete kind when enabled (1040-1068).
  `lat.md/precision-agronomy.md:93` calls `weatherYearFor` and the climate
  sequence "live" - neither has a production caller.
  `lat.md/weather.md:66` says `weatherYear` maps run days to climate years -
  `weatherYear(seed)` has no year input (1698-1704).
- **Fix:** update those sentences to the current authority split and drop the
  "live" claim until the helpers are wired.

## Checked and working

- Regimes are catalog-backed, validated and loaded into the run bundle
  (`catalog/climate.ts`, `catalog/loader.ts:282`), and the catalog reaches the
  climate system in production (`systems.ts#catalogSystemOptions`).
- Year zero receives a real seeded regime (`weather.ts:1019-1079`,
  `1200-1254`).
- One persisted climate authority (`createClimateSystem`), consumed by the
  single weather read path (`weatherForStateRead`).
- The shape table is asserted against the catalog at system creation
  (`weather.ts:1177-1197`, called at 1332).
- The persisted regime shifts temperature, precipitation amount, wet-day
  probability, solar/wind and GDD thermal time (`weather.ts:1954-1994`,
  `2170-2182`; `agronomy.ts:1379-1392`; `phenology.ts:508-531`).
- Whiplash suppression really prevents dry-wet-dry / wet-dry-wet label flips on
  the wet axis (`calibrated-weather.ts:96-129`).
