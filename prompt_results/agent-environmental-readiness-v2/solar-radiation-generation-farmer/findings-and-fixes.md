# Findings and fixes

Severity-ranked defects from the 2026-12-28 re-derivation of
`prompts/environmental-prompts/42-solar-radiation-generation-farmer.md`
against the current `src/` and `lat.md/` tree. Runtime findings were
reproduced on fixed seed `1` (and seeds `1-5` for the seed-sensitivity
comparison) through `createRun` + `createSession` + `invokeTool`; no live
model provider was used.

## F-01 — [High] Solar conversion cannot pay back in a 365-day season

- **Observed:** `ENERGY_ECONOMICS.solar` is 900,000c capital per acre against
  120,000c annual revenue (7.5-year payback); `energyNavDeltaCentsPerAcre` is
  −330,000c. On seed 1 (drought) one converted acre returned $1,399.76 total
  cash in the season (15.6% of capital) and terminal NAV fell ~$3,100. On
  seed 5 (cool) it returned $994.64 and NAV fell ~$3,500. A NAV-maximising
  365-day agent therefore has no profitable solar path.
- **Files/symbols:**
  `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`,
  `#energyNavDeltaCentsPerAcre`, `#energyPaybackYears`,
  `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`.
- **Fix:** choose one: add a no-upfront-capex lease/PPA path in
  `diversified-enterprises.ts` (site owned by a landlord, annual lease paid
  to the farm, no `equipment`/`cash` capital posting); or scale the one-season
  contract so conversion is NAV-neutral in a normal year; or re-scope this
  prompt in the harness to a multi-year ledger. Add a regression test that
  compares conversion vs keeping the field and asserts the intended sign of
  terminal NAV.

## F-02 — [High] Orientation quotes hide the 1-acre staged conversion

- **Observed:** `get_observation.diversified.energyQuotes` on seed 1 quoted
  the whole 40-acre field: `capitalCents: 36,000,000`, `affordable: false`
  for starting cash `10,000,000`. The prompt-cited `acres` schema allows
  `acres: 1` (`ENERGY_MIN_STAGE_ACRES = 1`), which costs 900,000c and is
  affordable. The quote carries neither `minStageAcres` nor a per-acre quote,
  so an agent that trusts it can conclude solar is unreachable.
- **Files/symbols:** `src/farmbench/engine/observe.ts` (`energyQuotes` loop),
  `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote`,
  `#ENERGY_MIN_STAGE_ACRES`.
- **Fix:** extend `energyConversionQuote`'s return with `minStageAcres`,
  `minCapitalCents` and `affordableAcres` (or a staged quote), render those in
  `buildObservation`, and have `get_enterprise_status` publish the same staged
  quote. Add a test that a farm with `cashCents = 10,000,000` shows an
  affordable 1-acre option.

## F-03 — [High] Mid-season conversion proration uses the full-year solar window

- **Observed:** `settle_energy_contracts` sums days `1..365` and passes that
  total to `settleEnergyContracts`, which multiplies it by
  `operatingFraction = (365 - installedDay + 1) / 365`. This credits a site
  with the whole-year radiation average rather than the days it operated. On
  seed 1 a day-300 install is credited 18.1% of annual solar when days
  300–365 are only 13.3% (1.36×); day 330 is 9.9% vs 6.4% (1.54×); day 100 is
  under-credited by ~7.0%.
- **Files/symbols:**
  `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
  (`operatingFraction`, `seasonSolarMj`), `#energySeasonSolarMjTotal`;
  `src/farmbench/tools/registry/diversification.ts` (`settle_energy_contracts`
  handler).
- **Fix:** pass the per-day solar source (or the `installedDay` window) into
  `settleEnergyContracts` and sum `dailySolar([installedDay, 365])` for a
  same-year site; keep the `operatingFraction` proration only for the
  contracted floor. Add a unit test for a day-200 install using known daily
  solar.

## F-04 — [Medium] `get_profit_levers` reports energy available on a 1-day proxy

- **Observed:** `opportunityAvailable` returns
  `case 'energy': return state.fields.length > 0;`. After converting the only
  seed-1 field it still reported the `energy` lever available; it never checks
  for an unconverted field, cash, or the 1-acre minimum, so it advertises a
  lever whose tool would fail.
- **Files/symbols:**
  `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`
  (`case 'energy'`), `#opportunityAvailabilityReport`.
- **Fix:** gate on an actually convertible field
  (`state.fields.some((f) => f.energyUse === undefined && f.cropStand === undefined && f.enterpriseUse === undefined && ...)`)
  and on `finance.cashCents >= ENERGY_ECONOMICS[tech].capitalCentsPerAcre *
  ENERGY_MIN_STAGE_ACRES`; return per-field reasons if needed. Add a test for
  the all-fields-converted and zero-cash cases.

## F-05 — [Medium] `get_field_status` never publishes `energyUse`

- **Observed:** after `convert_field_to_energy`, `get_field_status` returned
  a 74-key row with no `energyUse`, no site id and no `solarMj`; the only
  field-level signal was in `get_observation.diversified.energySiteFieldIds`.
  An agent checking field state sees a fallow field, not an energy site.
- **Files/symbols:**
  `src/farmbench/tools/registry/observability.ts#getFieldStatus`;
  field state type `src/farmbench/engine/state/field-state.ts` (`energyUse`).
- **Fix:** include `energyUse: field.energyUse` (and the matching `energySiteId`
  or `energySite` summary) in the field row, plus an `enablingTool:
  'get_enterprise_status'` hint while the row is unconverted. Add a
  regression test that converts a field and reads it back.

## F-06 — [Medium] The committed benchmark lens is a synthetic proxy

- **Observed:** the `solar-radiation-generation-farmer` counterfactual in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` calls
  `powerLens('solar-radiation-generation-farmer', 'power availabilityFactor',
  1, 0.5, ['sunny', 'low-radiation'])`, which flips
  `extendedSystems.power.availabilityFactor` and a synthetic `electricity`
  inventory lot. It does not exercise solar weather or
  `settleEnergyContracts`, so the published counterfactual evidence cannot
  prove the 40% seed spread found by this audit.
- **Files/symbols:**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`,
  `#LENS_COUNTERFACTUALS` (`solar-radiation-generation-farmer` entry).
- **Fix:** replace the proxy with a real two-arm lens that runs a 365-day
  solar-regime comparison (or at least settles a fixed 1-acre site on two
  seeds/regimes) and reports the cash/NAV delta; if not possible in the
  counterfactual harness, mark the lens `proxy: true` so evidence consumers
  do not over-claim.

## F-07 — [Medium] Grid-down at year-end silently strands export kWh

- **Observed:** `creditPowerExportMeter` returns the state unchanged when
  `extendedSystems.power.gridUp === false`; `settleEnergyContracts` still sets
  `lastSettledYearIndex` and posts the contracted half. The result reports
  `exportKwh` but no stranded/outage flag, and the meter never receives the
  kWh, so the export half cannot be recovered for that year.
- **Files/symbols:**
  `src/farmbench/engine/power-system.ts#creditPowerExportMeter`,
  `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`.
- **Fix:** return `{ gridDown, exportStrandedKwh }` from the settlement result
  (and optionally emit a notice), and either retain the export in
  `exportMeterKwh` for later settlement or record it as an outage loss that
  the agent can see. Add a test with `power.gridUp = false` on day 365.

## F-08 — [Low] `energyQuotes` still quotes fields already converted

- **Observed:** `buildObservation` loops `state.fields.slice(0, 8)` and calls
  `energyConversionQuote` for every field, including a field with
  `energyUse`. After the seed-1 conversion the observation still proposed
  converting F-001 to solar.
- **Files/symbols:** `src/farmbench/engine/observe.ts` (`energyQuotes` loop).
- **Fix:** skip `field.energyUse !== undefined` (or emit `available: false`
  with the existing site id) and dedupe against `energySiteFieldIds`.

## F-09 — [Low] Payback is not labelled advisory vs metered

- **Observed:** `convert_field_to_energy` returns `paybackYears: 7.5` and
  `get_observation` quotes 7.5, while `get_enterprise_status` uses the
  metered 6.43 after settlement. There is no `paybackBasis` field, so an
  agent cannot tell which number it is reading.
- **Files/symbols:**
  `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears`,
  `#energyConversionQuote`,
  `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`.
- **Fix:** return `paybackBasis: 'catalog' | 'metered'` alongside every
  `paybackYears` field, and surface it in `energyEconomics`/`energyQuotes`.
  Update `lat.md/enterprise-economics.md` to describe both.

## F-10 — [Low] Solar forecast uncertainty is borrowed from temperature noise

- **Observed:** `forecastWeather` computes `solarMj` using
  `tNoise * 0.3` rather than an independent solar error draw, so the solar
  p10/p90 band is narrow and perfectly correlated with temperature.
- **Files/symbols:** `src/farmbench/engine/weather.ts#forecastWeather`,
  `#forecastWeatherWithConfidence`.
- **Fix:** add a separate `solarNoise = normal(seed, 'weather', issuedDay,
  \`forecast-${targetDay}\`, 3) * errorScale * 2` and a solar-specific
  `solarSd`; keep the existing physical floor. Add a coverage test across
  horizons.

## F-11 — [Low] Export cash is a second, less obvious tool call

- **Observed:** `settle_energy_contracts` returns `exportKwh` and
  `exportTariffCentsPerKwh` but not a next-step pointer to `sell_power_export`;
  only `get_power_status` and `get_observation.energyExport` disclose the
  metered balance. An agent that stops after the annual settlement leaves the
  export half unpaid.
- **Files/symbols:**
  `src/farmbench/tools/registry/diversification.ts` (`settle_energy_contracts`
  data), `src/farmbench/engine/power-system.ts#powerExportQuoteCents`.
- **Fix:** add `exportCreditQuoteCents` and `enablingTool: 'sell_power_export'`
  to the settlement result when `exportKwh > 0`.

## Resolved since the matching audit (verified on this tree)

- **Published weather seed:** `runConfig.weatherSeed` is stamped by
  `publishWeatherSeed` in `facade.ts#createRun`; `energyWeatherSeedForState`
  reads it and falls back to a canonical hash (`source-verified`).
- **Ames-anchored fallback:** `fallbackClearSkySolarMj` normalises the
  clear-sky curve by `AMES_ANCHOR.solarMjPerM2PerDay` (`source-verified`).
- **`acres` schema:** `convert_field_to_energy` has a hand-written schema
  with `acres` and the `solar`/`wind` enum (`source-verified`).
- **Real conversion/settlement:** round-trip probe shows real ledger cash,
  structure NAV, decommission liability, metered kWh and seed-dependent
  revenue (`runtime-probed`).
- **Payback now metered after settlement:** 7.5 advisory → 6.43 after seed-1
  settlement (`runtime-probed`).
- **Mid-season full-year settlement:** day-gated to `NOT_DUE` before day 365
  (`runtime-probed`); note F-03 remains for the proration window.
- **New symbols present:** `power-system.ts#GENERATOR_REGISTRATION_KW`,
  `#GENERATOR_REGISTRATION_FUEL_L`, `phenology.ts#solarGddModifier` all exist
  and have callers (`source-verified`).

## Notes

- Previous report stubs in this folder were replaced from the current tree.
- No runtime 1,460-tick loop was completed: the full-realism tick costs ~3 s
  per phase in this environment; stage boundaries were probed with
  deterministic state reconstruction at the same tool surface.

## Implementation status (2026-12-30)

All findings were implemented at the engine/tool root and covered by
`tests/unit/engine/solar-radiation-readiness.test.ts` (13 passing tests).

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts` (`ENERGY_FINANCING_MODES`, `ENERGY_LEASE_CENTS_PER_KWH`, `energyLeaseAnnualRevenueCentsPerAcre`, `energyConversionQuote`, `convertFieldToEnergy`, `energyPaybackYears`, `settleEnergyContracts`); `src/farmbench/tools/registry/diversification.ts` (`convert_field_to_energy` schema/handler); `src/farmbench/engine/observe.ts` (`energyQuotes`) | `solar-radiation-readiness.test.ts` "F-01 a hosted solar lease is a capex-free, NAV-positive one-season path" — pass |
| F-02 | High | Implemented and verified | `energyConversionQuote` (`minStageAcres`, `minCapitalCents`, `affordableAcres`), `src/farmbench/engine/observe.ts` (`energyQuotes`), `src/farmbench/tools/registry/diversification.ts` (`get_enterprise_status.energyEconomics.*.stagedQuote`) | "F-02 quotes publish the 1-acre staged path and affordability" — pass |
| F-03 | High | Implemented and verified | `diversified-enterprises.ts` (`energySolarMjForWindow`, `EnergySettlementWeather.dailySolarMj`, `settleEnergyContracts` site window; tool passes `dailySolarMj`), `diversification.ts` (`settle_energy_contracts`) | "F-03 a mid-season site is priced on its actual operating-day solar window" — pass |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts` (`opportunityAvailable` `case 'energy'`) | "F-04 the energy profit lever disappears once no field is convertible" — pass |
| F-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`getFieldStatus` row: `energyUse`, `energySiteId`, `energyEnablingTool`) | "F-05 get_field_status publishes the energy seam after conversion" — pass |
| F-06 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`solarRadiationGenerationLens`, replacing `powerLens` for this id; no `proxy` flag) | "F-06 the solar prompt lens prices real regime-driven settlement, not a proxy" — pass |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` (`creditPowerExportMeter` retains kWh grid-down), `diversified-enterprises.ts` (`gridDown`, `exportStrandedKwh`) | "F-07 grid-down settlement retains metered export and reports it stranded" — pass |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` (`energyQuotes` filters `field.energyUse`) | "F-08 observation stops quoting fields already converted" — pass |
| F-09 | Low | Implemented and verified | `energyConversionQuote`, `convertFieldToEnergy`, `get_enterprise_status` (`energyEconomics.*.paybackBasis`, `energySiteStatus[].paybackBasis`), `observe.ts` (`energyQuotes[].paybackBasis`); `lat.md/enterprise-economics.md` | "F-09 paybackBasis distinguishes advisory from metered payback" — pass |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/weather.ts` (`forecastWeather` independent solar draw, `forecastWeatherWithConfidence` `solarSd`); `lat.md/weather.md` | "F-10 solar forecast error is independent of the temperature draw" — pass |
| F-11 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` (`settle_energy_contracts` adds `exportCreditQuoteCents`, `enablingTool: 'sell_power_export'`) | "F-11 settlement points the agent at the export credit tool" — pass |
| G-02.3 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast` default `days=1`), `src/farmbench/tools/registry.ts` (removed `get_weather_forecast` from `REQUIRED_TOOL_ARGS`) | "G-02.3 get_weather_forecast defaults days to 1 when omitted" — pass |
| G-04.4 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`plant_field` explicit `FIELD_IS_ENERGY_SITE` before frost gate) | "G-04.4 plant_field refuses a converted field with FIELD_IS_ENERGY_SITE" — pass |
| G-07.4 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` (`get_enterprise_status.energyDecisionComparison`) | Covered by F-02/F-09 enterprise-status assertions — pass |

