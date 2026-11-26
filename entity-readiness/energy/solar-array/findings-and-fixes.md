# Findings and fixes — solar array

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or economically exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized drift. Every fix is prose-only; no source was modified.

## F-01 [High] Provider schema cannot express `technology`

- Evidence: **source-verified**. `src/farmbench/tools/registry/diversification.ts#convert_field_to_energy` reads `stringArgAny(input, 'technology')`, but `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` and `#TOOL_ARG_KEYS_BY_NAME` contain no `technology` (grep count 0); `tools/registry.ts#fallbackInputSchema` emits `additionalProperties:false`, and `exportToolSchemas` publishes that schema. Dispatcher validation uses the broader `validationSchemaFor('markets')`, so text-mode calls can pass it while native tool calls cannot.
- Fix: add `technology` (and a `site` alias) to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts`, or give `convert_field_to_energy` a hand-written `inputSchema` with an enum of `ENERGY_TECHNOLOGIES`.
- Positive regression: `exportToolSchemas()` entry for `convert_field_to_energy` admits `{technology:'solar',fieldId:'F-001',acres:1}` and a native `invokeTool` creates one `energySites` record plus one structure.
- Negative regression: `{technology:'nuclear',...}` is rejected `VALIDATION_ERROR` and posts no ledger entry; omitting `technology` leaves zero sites unchanged.

## F-02 [High] Outage reporting erases the export meter

- Evidence: **source-verified**. `power-system.ts#reportGridOutage` constructs a fresh `PowerState` with only grid/generator/outage/cause fields, discarding `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`. Both `reportStormGridOutage` (called by `events.ts#createEventSystem`) and `report_grid_outage` in `operations.ts#operationsToolEntries` reach it.
- Fix: in `reportGridOutage`, spread `prior` (and preserve each optional meter field as `installGenerator` and `creditPowerExportMeter` already do) instead of rebuilding the object.
- Positive regression: credit 1,000 kWh, report a 2-day outage, then `powerExportQuoteCents` still reports 1,000 exportable kWh at 8¢.
- Negative regression: a storm outage cannot change `exportedKwh` or `exportCreditTotalCents`; `assertStateInvariants` still passes.

## F-03 [High] Export settles with the grid down

- Evidence: **source-verified**. `power-system.ts#settlePowerExport` checks only `exportableKwh > 0 && creditCents > 0`; it never calls `powerAvailable`/checks `power.gridUp`. `creditPowerExportMeter` is also unconditional. `reportGridOutage` sets `gridUp:false` yet cash can still be posted by `sell_power_export`/`settle_power_export`.
- Fix: require `powerAvailable(state)` (or `state.extendedSystems?.power?.gridUp`) in `settlePowerExport` and return a specific `GRID_DOWN` code with `enablingTool: 'get_power_status'`; keep the meter balance intact on rejection.
- Positive regression: with grid up, metered 1,000 kWh settles 8,000¢ once; meter zeroes.
- Negative regression: with `gridUp:false`, the same state returns `GRID_DOWN`, no ledger posting and unchanged meter.

## F-04 [High] Export payout ignores lien release

- Evidence: **source-verified**. `lienSaleGuard` and `SALE_REQUIRES_LIEN_RELEASE` are live in `markets.ts`, `market-channels.ts`, `structures.ts`, `manure.ts` and others (grep 17/27 files), but absent from `diversification.ts` and `power-system.ts`. Both export tools post cash unconditionally.
- Fix: import `lienSaleGuard` in `tools/registry/diversification.ts` and check the site/meter collateral id before `settlePowerExport`, returning `SALE_REQUIRES_LIEN_RELEASE` with `lien.reason`.
- Positive regression: pledged site with a recorded release settles at the engine tariff.
- Negative regression: pledged site without release returns `SALE_REQUIRES_LIEN_RELEASE`, meter and cash unchanged.

## F-06 [Medium] Solar generation uses season-to-date irradiation

- Evidence: **source-verified**. `diversification.ts#settle_energy_contracts` calls `energySeasonSolarMjTotal(state.clock.day, …)`, which sums days `1..clock.day`; wind branch in `diversified-enterprises.ts#settleEnergyContracts` uses the full `8760` hours. Settling on day 100 therefore prices ~27% of the year while wind prices a full year.
- Fix: pass a full-horizon day count (`365`) to `energySeasonSolarMjTotal` and keep the site's `lastSettledSolarMjTotal` for audit; expose the season day count in tool data.
- Positive regression: settle on day 100 and day 365 with the same seed: solar kWh and contract cash agree within rounding.
- Negative regression: moving settlement earlier cannot raise or lower revenue by changing the summation window; below-floor cases still pay the 40% floor.

## F-07 [Medium] `solarMjToday` is not the settlement signal

- Evidence: **source-verified**. `observe-views.ts#buildObservationContext` sets `todayWeather = dailyWeather(seed, clock.day)` and `observe-views.ts#projectFieldView` publishes `solarMjToday: weatherView.solarMj`. Settlement reads `weatherForRunDay` (`diversification.ts#settle_energy_contracts`), which applies `REGIME_SOLAR_WIND`/`applyClimateRegimeState`. Drought 1.15 / wet 0.7 / heat 1.1 / cool 0.85 therefore move cash but not the field readout; with no seed the readout defaults to 0.
- Fix: derive the observation weather from `weatherForRunDay({seed, climate: state.climate, yearIndex, day})` and fall back to `dailyWeather` only when no seed exists.
- Positive regression: in a wet regime, observed `solarMjToday` equals the regime-adjusted value used by `weatherForRunDay`.
- Negative regression: neutral and wet regimes with the same seed show the documented 0.7 solar ratio in observation and settlement.

## F-09 [Medium] Status tools omit decision-critical energy fields

- Evidence: **source-verified**. `diversification.ts#get_enterprise_status` returns raw `diversified`, `energyEconomics` and decommission liability; it does not return structure condition, `ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_GRID_EXPORT_SHARE`, a settlement due day or the next enabling tool. `observe.ts#buildObservation` exposes only counts in `diversified` and no energy deadline in `namedDeadlines`.
- Fix: extend `get_enterprise_status` with per-site `condition`, `capacityKw`, `performanceRatio`, floor share, export share, a `settlementDueDay` and `enablingTool: 'settle_energy_contracts'`, plus the same fields in `buildObservation`.
- Positive regression: after conversion the agent can read floor, share, condition and due day from one status tool.
- Negative regression: after settlement the same tool reports `ALREADY_SETTLED` state and the next export tool, with no cash change from reading.

## F-10 [Low] Invariants do not cover meter or digester seams

- Evidence: **source-verified**. `state/invariants-extra.ts#assertDiversifiedState` validates only agritourism events and energy sites; `#assertLeverageState` validates outage days, generator kW/fuel but not `exportMeterKwh`, `exportedKwh`, `exportCreditCents` or `lastExportYearIndex`.
- Fix: add bounded non-negative checks for all meter fields and for digester count/id in `assertDiversifiedState`.
- Positive regression: a legal credited meter passes `runTick`'s `assertStateInvariants`.
- Negative regression: a negative `exportMeterKwh` or duplicate digester id throws a domain-labelled invariant error before persistence.

## F-11 [Low] Fallback solar curve is not anchor-normalized

- Evidence: **source-verified**. `diversified-enterprises.ts#energySeasonSolarMjTotal` falls back to `8 + 12 sin(day/365 π)`, while `weather.ts#clearSkySolarMj` uses the `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ` normalization.
- Fix: reuse the anchor-normalized helper (export it from `weather.ts`) in the fallback path.
- Positive regression: fallback season total matches the normalized clear-sky total within 1%.
- Negative regression: removing weather input cannot inflate season kWh above the published anchor path.
