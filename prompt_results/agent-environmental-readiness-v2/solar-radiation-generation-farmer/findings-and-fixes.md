# Findings and fixes — solar-radiation generation (re-audit)

Verdict **NEEDS-WORK**: sunlight is a real, seeded, forecast and settled input, and the
day-1 settlement exploit is closed, but the solar enterprise is economically unviable in
the scored 365-day horizon, a late-installed site still collects a full season, and the
payback/lens surfaces remain proxies.

No runtime probe was run in this re-audit: no tests, no `bun run check`, no 365-day
simulation. Every claim below is **source-verified** (read in this checkout) or
**committed-artifact** (committed doc/artifact/test file). **historical** is used only where
a CHANGELOG/lat.md past change is cited. There are no runtime-probed findings.

## Resolved since previous audit

- **Settlement cannot bank a season early.** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
  now returns `NOT_DUE` with `settlementDueDay`/`currentDay` when `clock.day < ENERGY_SETTLEMENT_DAYS`
  (lines 920–932), and the tool exposes no season total on that path. Pinned by
  `tests/unit/energy-fixes-weather.test.ts` (F-06/F-07) and `tests/unit/engine/diversified-enterprises.test.ts`
  ("annual energy settlement waits for the settlement day"). [source-verified + committed-artifact]
- **Metered payback exists in the engine.** `#energyPaybackYears(technology, site?, conditionPct?)`
  (lines 384–425) prices `lastSettledKwhGenerated` through the same floor/buy/export formula as
  settlement and derates by current condition. Pinned by `tests/unit/engine/diversified-enterprises.test.ts`
  ("energy payback follows metered generation and condition"). [source-verified + committed-artifact]
- **A solar-named counterfactual lens is published.** `solar-radiation-generation-farmer` is in
  `COUNTERFACTUAL_SPECS` and in `docs/reference/scripted-year-baseline.json` (delta 1,320,000c,
  pass). [committed-artifact]
- **Published weather seed.** `publishWeatherSeed` (`src/farmbench/engine/run-config.ts:393`) is called from
  `createRun` (`src/farmbench/engine/facade.ts:217`), and `energyWeatherSeedForState` prefers
  `runConfig.weatherSeed` over the old hash. [source-verified]
- **Ames-anchored fallback.** `fallbackClearSkySolarMj` rescales the clear-sky curve by
  `AMES_ANCHOR.solarMjPerM2PerDay / (8 + 24/π)` (`src/farmbench/engine/diversified-enterprises.ts:857`).
  [source-verified]
- **`acres` is a real convert argument.** It is declared in the hand-written schema
  (`src/farmbench/tools/registry/diversification.ts:209`) and reaches `convertFieldToEnergy`.
  [source-verified]
- **Conversion and settlement are real state/ledger mutations**, not notices: capital and
  decommission postings with once keys, `EnergySite` records, field `energyUse`, cash/income
  settlement postings, and export metering. [source-verified]
- **`GENERATOR_REGISTRATION_KW` / `GENERATOR_REGISTRATION_FUEL_L` are wired** into generator
  registration (`src/farmbench/tools/registry/infrastructure.ts:230-235`). [source-verified]
- **`solarGddModifier` is reachable in production** through `quarterlyCropGdd` →
  `effectiveGddForDay` for long-day stands (`src/farmbench/engine/agronomy.ts:1379-1392`).
  [source-verified]

## Previous findings status

| Old | Status | Remaining |
|---|---|---|
| F1 settlement can price a full year on any day | **Partially resolved** | Day gate added; a site installed mid-season still gets a full 365-day season, and the once marker is bound to `yearIndex`, not the operating range. |
| F2 payback ignores metered output | **Partially resolved** | Engine supports it; every public caller still passes no site, so the agent sees the flat 7.5/8.75-year quote. |
| F3 no solar counterfactual lens | **Partially resolved** | A lens id exists, but it is the generic power-availability proxy (shared careful-arm hash with other power lenses). |
| F4 contracted floor makes revenue partly radiation-independent | **Still present** | Floor is 20% of the annual contract and is not scaled by generation or structure condition. |
| F5 energy economics are provisional engine constants | **Still present** | `ENERGY_ECONOMICS` (and more) are absent from `PROVISIONAL_REGISTER`. |
| F6 solar forecast band shares the temperature error | **Still present** | Point error and p10/p90 band are both `temperature × 0.3`; solar is not a submittable or scored forecast variable. |

---

# Open findings (severity-ranked)

## High

### F1 [High] [previously High, partially resolved] Settlement pays a full 365-day season to a site installed mid-season

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (lines 920–932 gate only
  `clock.day < ENERGY_SETTLEMENT_DAYS`; lines 947–960 price every due site from the full-season total),
  `#energySettlementOnceKey` (lines 508–513 keys `energy-settlement:<id>:<installed stamp>:<capital>:<yearIndex>`),
  `src/farmbench/tools/registry/diversification.ts` settlement handler (lines 267–283 sums days 1..365),
  `EnergySite.installedYearIndex/installedDay` (lines 224, 736–737).
- **Why:** the season solar total is summed over all 365 days regardless of when the site existed. A site
  converted on day 300 settles on day 365 with a full year of irradiation and a full annual contract
  value. The once marker is keyed on the settlement year, not the observed day range, so the overpayment
  is banked and cannot be corrected. The previous "settle on day 1 with future weather" exploit is closed,
  but this operating-window part is not.
- **Fix:** in `settleEnergyContracts`, bound the priced days to the site's operating window
  (`installedYearIndex/installedDay` → min(365, days operated)), or prorate by operating days and report
  `operatingDays`; key the once marker on the observed range. The tool should pass the observed range
  (`1..state.clock.day`) with the weather.
- **Evidence:** source-verified.

### N1 [High] [new] One-season energy economics are structurally NAV-negative; the solar persona cannot profit in 365 days

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` (lines 83–91; solar 900,000c
  capital vs 120,000c annual revenue = 7.5-year payback), `#convertFieldToEnergy` structure write
  (lines 800–810: `resaleValueCents = capital × DIVERSIFIED_RESALE_SHARE` 0.6, **no
  `fullResaleValueCents`**), `#energyNavDeltaCentsPerAcre` (lines 427–443, returns −330,000c/acre),
  `src/farmbench/engine/scoring.ts#structureNavBasisCents` (lines 431–437) and the structures sum
  (lines 790–796), `#outstandingObligationsCents` (lines 1554–1585 includes the 10% decommission payable),
  `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (lines 540–552 stamps the 60% basis on
  the first wear/repair write, so it is permanent).
- **Why:** a newly built energy structure is counted in NAV at 60% of cost from day one, while its
  10% decommission liability is also subtracted and only one year of revenue can arrive inside the
  scored horizon. Holding NAV delta per acre ≈ 540,000 + 120,000 − 900,000 − 90,000 = −330,000c even
  after a perfect settlement. Other structure paths stamp a full-condition basis
  (`src/farmbench/engine/infrastructure-assets.ts:633-634`), so the energy asset is the outlier.
  The committed reference year is unprofitable on all three seeds
  (`docs/reference/scripted-year-baseline.json:14-44`).
- **Fix:** decide the intent and make it explicit. Either (a) give the energy structure a holding
  basis distinct from its 60% sale/liquidation quote (a new field read by NAV only, or stamp
  `fullResaleValueCents` and keep the sale quote on `resaleValueCents`), or (b) add a going-concern
  contract value (e.g. capitalized annual revenue) to NAV, or (c) recalibrate `ENERGY_ECONOMICS` so
  one season is not dominated by a 40% write-off. If the multi-year loss is intended, say so in the
  conversion result and the persona docs instead of advertising 7.5-year payback.
- **Evidence:** source-verified + committed-artifact.

## Medium

### F2 [Medium] [previously High, partially resolved] Metered payback is implemented but absent from every tool surface

- **Where:** `#energyPaybackYears` supports `(site, conditionPct)` at
  `src/farmbench/engine/diversified-enterprises.ts:384-425`, but both callers pass only the technology:
  `src/farmbench/tools/registry/diversification.ts:458` (`get_enterprise_status.energyEconomics`) and
  `src/farmbench/engine/diversified-enterprises.ts:834` (conversion result). `energySiteStatus`
  (diversification.ts:476–504) publishes condition/capacity but no payback or settled revenue.
- **Why:** the agent making the siting decision still sees the flat 7.5/8.75-year advisory; a cloudy,
  damaged or low-output site advertises the same number as a perfect one. The engine capability has no
  caller, so the previous finding is only fixed at the library level.
- **Fix:** in `get_enterprise_status.energySiteStatus` (and the conversion result after a settlement),
  call `energyPaybackYears(site.technology, site, condition)` and publish `paybackBasis:
  'metered' | 'advisory'` plus `annualRevenueCents`, `lastSettledKwhGenerated`, `lastSettledSolarMjTotal`.
- **Evidence:** source-verified.

### F3 [Medium] [previously Medium, partially resolved] The "solar" counterfactual is the generic power-availability proxy

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` `powerLens` (lines 610–647) patches
  `extendedSystems.power.availabilityFactor` and a synthetic `electricity` lot; the solar entry is
  `powerLens('solar-radiation-generation-farmer', 'power availabilityFactor', 1, 0.5, ...)`
  (lines 1007–1013). `PAIRED_ENVIRONMENTAL_LENSES` (lines 1827–1860) has no solar entry.
  `docs/reference/scripted-year-baseline.json:736-744` records the lens (delta 1,320,000c) with
  `carefulHash` `5b3145…`, the same careful hash as `weather-damage-to-panels-farmer` and
  `storm-outage-automation-farmer`.
- **Why:** the lens named for this persona never varies solar radiation and never touches an energy
  site's settlement; it prices a one-day power-availability proxy identical to the other power lenses.
  `lat.md/validity-evidence.md:21` documents that advisory seams use "the nearest priced proxy", so this
  is by convention, not evidence for radiation → revenue.
- **Fix:** add a paired lens that converts a field to solar in both arms, patches the climate/solar seam
  (or the site's `lastSettledSolarMjTotal`), settles on a multi-day horizon and requires a positive NAV
  delta, publishing per-site `kwhGenerated` and `revenueCents` in the evidence.
- **Evidence:** source-verified + committed-artifact.

### F4 [Medium] [still present] The contracted floor is independent of generation and structure condition

- **Where:** `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`src/farmbench/engine/diversified-enterprises.ts:105`),
  applied in `#settleEnergyContracts` (lines 969–973) as
  `annualRevenue × 0.4 × (1 − ENERGY_GRID_EXPORT_SHARE)` (20% of the annual contract), also in
  `#energyPaybackYears` (lines 414–418).
- **Why:** a zero-radiation year and a wrecked structure (condition 0 → `conditionFactor` 0) still collect
  20% of the annual contract every year. A bad solar year is cushioned and the radiation signal in profit
  is compressed; a destroyed site out-earns a barely working one relative to its resource.
- **Fix:** scale the floor by a minimum-availability factor (e.g. realized `conditionFactor` and a
  minimum generation share), or publish the floor as an explicit contract guarantee on the site record
  with its term. At minimum, document the guarantee and exclude condition-0 sites.
- **Evidence:** source-verified.

### N2 [Medium] [new] Staged conversion is a one-way dead end

- **Where:** `convert_field_to_energy` schema `acres` (`src/farmbench/tools/registry/diversification.ts:209`),
  `energyConversionQuote` (lines 165–204), `#convertFieldToEnergy` (lines 683–845; whole-field `energyUse`
  write at 785–793, `staged` flag at 833), and `src/farmbench/engine/agronomy.ts:1328-1338` which skips the
  whole field when `energyUse` is set.
- **Why:** a partial `acres` conversion charges only for the converted acres but disables cropping on the
  entire field, and a second conversion is refused with `ALREADY_CONVERTED` (lines 702–704). There is no
  tool that adds capacity to an existing site (grep shows `energySites` is only appended by convert and
  cleared by retire). The agent pays a staged price and permanently strands the rest of the field.
- **Fix:** either refuse `acres < field.acres` until an extend path exists, or persist converted acres
  (per field/zone) so the remaining acres stay croppable and a follow-up `convert_field_to_energy`
  extends the same site (with the once keys bound to the new capital tranche).
- **Evidence:** source-verified.

### N3 [Medium] [new] Electricity has three price authorities and on-farm solar never offsets on-farm power use

- **Where:** `src/farmbench/engine/power-system.ts#POWER_EXPORT_CENTS_PER_KWH`/`POWER_BUY_CENTS_PER_KWH`
  = 8 (lines 56–60) and `#catalogPowerPrices` (lines 69–87); `src/farmbench/catalog/data/products/utility.json`
  prices electricity at 12c/kWh; `src/farmbench/engine/water-rights.ts#DEFAULT_ELECTRICITY_CENTS_PER_KWH`
  = 12 (lines 103–104) for irrigation pumping. Every `catalogPowerPrices()` call in production passes no
  catalog (`diversified-enterprises.ts:411,962,1023`, `power-system.ts:611`). Generation only credits
  `power.exportMeterKwh` (`#creditPowerExportMeter`, lines 523–565); `#powerAvailable` (lines 233–242)
  reads grid/generator and never the energy sites.
- **Why:** the same kWh is worth 8c when the solar enterprise sells it and 12c when the farm buys it for
  irrigation; the catalog price is never bound. The solar asset also cannot keep the farm running during
  an outage or offset its own power bill, so its only economic contact with the farm is the export meter.
- **Fix:** load the catalog electricity product into a `PowerPriceCatalog` at run creation and pass it to
  `catalogPowerPrices`/`settlePowerExport` (and to water-rights); decide whether on-farm generation is
  netted against farm load before export and implement that on one meter.
- **Evidence:** source-verified.

### N4 [Medium] [new] Forecast truth ignores the persisted climate regime

- **Where:** `src/farmbench/engine/weather.ts#forecastWeather` (lines 604–688): when `field.fieldId` is
  absent it returns `dailyWeather(seed, targetDay)` and drops `field.climate`/`yearIndex` (lines 647–656);
  `get_weather_forecast` calls it with no field (`src/farmbench/tools/registry/observe.ts:555-560`);
  observation `forecastOutlook` passes `{yearIndex, climate}` but no fieldId
  (`src/farmbench/engine/observe-views.ts:2350-2369`).
- **Why:** settlement resolves the day through `weatherForRunDay`, which applies the regime's solar
  multiplier (drought ×1.15, wet ×0.7, `src/farmbench/engine/weather.ts:1399-1434`, `#REGIME_SOLAR_WIND`
  lines 2170–2182). The forecast resolves the neutral curve instead, so in a non-neutral year every
  published solar band is biased exactly when the agent needs it. The `ForecastFieldOptions.climate`
  field is accepted but ineffective without a fieldId.
- **Fix:** resolve forecast truth through `weatherForStateRead({seed, climate, yearIndex, day})` (or pass
  `fieldId`), and add a test that a persisted regime changes the published solar forecast.
- **Evidence:** source-verified.

### N5 [Medium] [new] No deadline or alert for the day-365 energy settlement

- **Where:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 590–…) enumerates contracts,
  specialty deliveries, options, futures, loans, insurance, certifications, leases, negotiations and
  obligations, but no energy settlement. Power alerts cover only outage/fuel
  (lines 939–960, 1713–1725). `settleEnergyContracts` is the only settlement caller (grep), and its
  `NOT_DUE` result points `enablingTool` at itself (lines 922–931).
- **Why:** settlement is manual, only legal on day 365, and a missed day forfeits the entire year's
  contracted revenue with no retry. The export share is credited to `power.exportMeterKwh`, which is not
  a NAV bucket (grep in `src/farmbench/engine/scoring.ts` finds no export-meter asset), so unsold export
  is also lost at year end; a settlement made in the evening phase has no later phase to sell it. The
  observation shows only a bare `settlementDueDay: 365`, so the agent must remember the last day.
- **Fix:** push a named deadline (and alert) for each unsettled site from day 305 with
  `enablingTool: 'settle_energy_contracts'`, make the `NOT_DUE` hint actionable (`end_phase`) instead of
  self-referential, or auto-settle in the year-end Night tick.
- **Evidence:** source-verified.

## Low

### F5 [Low] [still present] Provisional energy constants are not registered

- **Where:** `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` (line 54) has no energy rows;
  `ENERGY_ECONOMICS` (`diversified-enterprises.ts:83`), `ENERGY_METER_PROFILES` (line 94),
  `ENERGY_CONTRACTED_FLOOR_SHARE` (105), `ENERGY_GRID_EXPORT_SHARE` (283), `DIVERSIFIED_RESALE_SHARE`/
  `DIVERSIFIED_DECOMMISSION_SHARE` (266–268), `POWER_*_CENTS_PER_KWH` (`power-system.ts:57-60`),
  `GENERATOR_REGISTRATION_*` (103–104) and `REGIME_SOLAR_WIND` (`weather.ts:2170`) are all bare constants.
- **Fix:** add rows (owner, issue, tolerance, source binding) for each, e.g.
  `energy-solar-capital-cents-per-acre`, `energy-solar-annual-revenue-cents-per-acre`,
  `energy-meter-capacity-kw-per-acre`, `energy-contracted-floor-share`, `energy-grid-export-share`,
  `power-buy-cents-per-kwh`, `power-export-cents-per-kwh`.
- **Evidence:** source-verified.

### F6 [Low] [still present] Solar forecast error is borrowed from temperature and is never scored

- **Where:** `src/farmbench/engine/weather.ts#forecastWeather` line 676 (`solarMj: truth.solarMj + tNoise * 0.3`),
  `#forecastWeatherWithConfidence` lines 716–721 (`temperatureSd * 0.3`), `#forecastIntervalCoverage`
  lines 1863–1870 (non-builtin variables need a resolver), and
  `src/farmbench/engine/marketing-plan.ts#forecastIntervalCoverageAllVariables` lines 653–660
  (resolvers only for tMaxC/tMinC/precipMm/rainProbability). `submit_forecast` accepts only
  tMaxC/tMinC/precipMm/rainProbability/price (`src/farmbench/engine/info-state.ts:128-134`,
  `src/farmbench/tools/registry/info-economy.ts:240-249`).
- **Why:** at horizon 1 the temperature SD is 0.85 °C, so the solar half-width is ±0.26 MJ against a
  daily solar range of roughly 2–20 MJ: the band is overconfident by an order of magnitude and the point
  forecast is near-oracle. Because solar is not a submittable variable, no coverage statistic can ever
  correct it.
- **Fix:** give solar its own error model (e.g. scale by clear-sky fraction or a measured solar skill
  curve), add `solarMj` to `ForecastVariable`, the `submit_forecast` parser and the truth resolvers, and
  score its coverage against the calibration band.
- **Evidence:** source-verified.

### N6 [Low] [new] Settlement returns only farm-wide aggregates, so revenue cannot be attributed to a site

- **Where:** `#settleEnergyContracts` data (lines 1066–1078) returns `kwhGenerated`, `contractedKwh`,
  `exportKwh` and `conditionFactor` (only `settlements[0]`), and `revenueCents`; no per-site rows, though
  the state stamps each site (`lastSettled*`, lines 1035–1055).
- **Why:** with up to 20 mixed solar/wind sites the agent cannot tell which site earned, which hit the
  floor, or which is worth repairing/retiring; a per-site table is the decision input.
- **Fix:** return `sites: [{siteId, technology, kwhGenerated, contractedKwh, exportKwh, floorApplied, revenueCents, conditionFactor}]` and keep the totals.
- **Evidence:** source-verified.

### N7 [Low] [new] Missing weather is silently replaced in both the status and the settlement

- **Where:** `src/farmbench/tools/registry/diversification.ts#regimeWeatherForDay` (lines 60–74) catches
  every error and returns `undefined`; the settlement maps it to `NaN` (lines 268–273);
  `#energySeasonSolarMjTotal` (`diversified-enterprises.ts:870-883`) substitutes
  `fallbackClearSkySolarMj(day)` for any non-finite reading; `get_enterprise_status` publishes
  `solarMjToday: weather?.solarMj ?? 0` (line 468).
- **Why:** a broken climate/seed path pays a plausible clear-sky season and reports "0 solar" today, with
  no signal that the settlement was not based on observed weather. The agent cannot distinguish a
  fallback from a real low-radiation day.
- **Fix:** count fallback days and return `fallbackDays`/`weatherSource` in the result (and `null` rather
  than 0 in the status), or refuse settlement when any day is unresolved.
- **Evidence:** source-verified.

### N8 [Low] [new] `solarAnchorGapMj` compares one day to an annual mean, and the run-mean helper is dead

- **Where:** `src/farmbench/engine/observe-views.ts:2310` publishes
  `solarAnchorGapMj: amesSolarAnchorGapMm(todayWeather.solarMj)`; `amesSolarAnchorGapMm`
  (`src/farmbench/engine/calibrated-weather.ts:45-50`) subtracts the annual anchor; the season-mean
  helper `amesSolarAnchorGapForRun` (`src/farmbench/engine/weather.ts:2185-2191`) has no caller.
- **Why:** a winter day always reads a large negative gap and a summer day positive, independent of
  whether the year is on calibration; the function name says `Mm` though it returns MJ, inviting a units
  misread. There is also no season-to-date solar total beside the precipitation one
  (`seasonToDatePrecipMm`, observe-views.ts:2234).
- **Fix:** publish the season-mean (or season-to-date mean) gap using `amesSolarAnchorGapForRun`, rename
  `amesSolarAnchorGapMm` → `amesSolarAnchorGapMj`, and add `solarSeasonToDateMj` next to the
  precipitation field.
- **Evidence:** source-verified.

### N9 [Low] [new] The clear-sky mean is duplicated in two modules

- `CLEAR_SKY_SOLAR_MEAN_MJ` is defined privately in `src/farmbench/engine/weather.ts:399` and again in
  `src/farmbench/engine/diversified-enterprises.ts:848` (the comment claims it is "shared with
  weather.ts"). The two copies can drift and silently change the fallback basis. **Fix:** export one
  constant from weather.ts and import it. [source-verified]

### N10 [Low] [new] Energy asset ids can be reused after retirement and collide with an old settlement once key

- **Where:** `#nextDiversifiedAssetId` (`diversified-enterprises.ts:529-542`) only scans existing records,
  and `retireDiversifiedEnterprise` clears the collection (lines 1524–1534). The settlement once key
  includes id + install stamp + capital (lines 491–513).
- **Why:** retire all sites, then re-convert the same acreage/technology on the same day of the same
  year: the new site gets the same id, stamp and capital, so its `energy-settlement:` once key already
  exists and the legitimate settlement is skipped as `ALREADY_SETTLED`.
- **Fix:** keep a persisted id high-water mark (or add a monotonic nonce to the lifecycle key) so a
  retired id is never reused.
- **Evidence:** source-verified.

### N11 [Low] [new] Dead and asymmetric diversified-energy helpers

- `#energyShortfallLoadSheddingNote` (`diversified-enterprises.ts:1102-1120`) is exported and documented
  as document-only but has no caller anywhere in `src/` (grep). Either consume it in the enterprise
  status or delete it. [source-verified]
- `#settleBiogasRevenue` (lines 1258–1386) has no settlement-day gate while `settleEnergyContracts`
  does, so a digester's flat annual revenue can be collected on day 1. Add the same day gate (or
  document why flat biogas is exempt). [source-verified]

### N12 [Low] [new] The solar annual mean is enforced only by a unit test; no calibration band or monthly normals

- **Where:** `AMES_ANCHOR.solarMjPerM2PerDay` is 15.3 (`calibrated-weather.ts:19-30`) and
  `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts:396-…`) has precipitation and July
  temperature bands but no solar band; `CLOUD_FACTOR_MEAN = 0.86` (`weather.ts:401`) is a hand-set
  expected attenuation; the seasonal shape is one sine (`clearSkySolarMj`, lines 409–416). The ±10%
  check lives in `tests/unit/engine/weather-calibrated-live.test.ts:61-70`.
- **Why:** a calibration regression would be caught only if that test runs; the published band registry
  and the operator calibration report cannot see solar, and the monthly distribution is unmodelled
  (one sine, not Ames monthly normals).
- **Fix:** add a `weather-annual-solar-mj` band around 15.3 ±15% (and a monthly-shape band), register
  `CLOUD_FACTOR_MEAN` as provisional, and load monthly solar normals instead of the single sine.
- **Evidence:** source-verified + committed-artifact.

---

## Verified working (carried forward)

- **source-verified** `dailyWeather` produces seeded, cloud/precip-varying `solarMj`, normalized to the Ames annual mean
  (`src/farmbench/engine/weather.ts:409-508`).
- **source-verified** `forecastWeatherWithConfidence` publishes a `solarMj` p10/p50/p90 band
  (weather.ts:691–731) and the observation exposes it (`observe-alerts.ts#publishedForecastBand`).
- **source-verified** regime multipliers reach both settlement and status through one resolver
  (`weatherForRunDay` → `resolveWeatherForDay` → `applyClimateRegimeState`).
- **source-verified** `convertFieldToEnergy` charges capital through the ledger with once keys and books
  the decommission liability once; a replayed conversion is refused.
- **source-verified** `settleEnergyContracts` meters kWh from the season `solarMj`, splits contracted vs
  grid-export kWh, posts once per site-year, and the export share is cashed only by
  `sell_power_export`/`settle_power_export`.
- **source-verified** `AMES_ANCHOR.solarMjPerM2PerDay` (15.3) anchors both the live clear-sky curve and
  the settlement fallback.
