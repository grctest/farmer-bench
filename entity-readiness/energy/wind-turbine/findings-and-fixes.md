# Findings and fixes — wind turbine site

Every finding is source-verified; fixes are prose-only proposals. No source was modified.

## F-01 [High] Provider schema cannot express `technology`

- Evidence: `diversification.ts#convert_field_to_energy` reads `technology`, but `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`/`#TOOL_ARG_KEYS_BY_NAME` contain no `technology`; `registry.ts#fallbackInputSchema` is closed and `exportToolSchemas` publishes it.
- Fix: add `technology` to `COMMON_TOOL_ARG_KEYS`, or give `convert_field_to_energy` a hand-written enum schema over `ENERGY_TECHNOLOGIES`.
- Positive regression: native call `{technology:'wind',fieldId:'F-001',acres:1}` creates a wind site with 6 kW/acre and PR 0.35.
- Negative regression: `technology:'solar'` on a wind-only test path or an unknown technology is rejected with no ledger posting.

## F-02 [High] Outage reporting erases the export meter

- Evidence: `power-system.ts#reportGridOutage` rebuilds `PowerState` without `exportMeterKwh`, `exportedKwh`, `exportCredit*`, `lastExportYearIndex/Day`; reached from `events.ts#createEventSystem` and `operations.ts#report_grid_outage`.
- Fix: preserve all meter fields by spreading `prior` in `reportGridOutage` as `installGenerator`/`creditPowerExportMeter` do.
- Positive regression: credited 1,000 kWh survives a storm outage and still quotes 8,000¢.
- Negative regression: storm outage changes only `gridUp`, `outageDaysRemaining` and `cause`; cumulative export totals are unchanged.

## F-03 [High] Export settles while the grid is down

- Evidence: `power-system.ts#settlePowerExport:442-466` has no `powerAvailable`/`gridUp` check; `sell_power_export`/`settle_power_export` call it unconditionally.
- Fix: gate settlement on `powerAvailable(state)` and return `GRID_DOWN` with `enablingTool: 'get_power_status'`, preserving the meter.
- Positive regression: grid-up wind export pays once at 8¢/kWh.
- Negative regression: grid-down wind export returns `GRID_DOWN` and posts no cash.

## F-04 [High] Export payout ignores lien release

- Evidence: `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` are live across market tools but absent from `diversification.ts` and `power-system.ts`.
- Fix: call `lienSaleGuard(state.programsState?.applications ?? [], site.id)` in both export handlers before settlement.
- Positive regression: released lien settles export cash normally.
- Negative regression: pledged wind site without release returns `SALE_REQUIRES_LIEN_RELEASE` with no cash or meter change.

## F-06 [Medium] Wind and solar use incomparable generation windows

- Evidence: `diversified-enterprises.ts#settleEnergyContracts:769-772` uses `8760 × windMultiplier` for wind but `energyKwhForDay(seasonSolarMj, …)` for solar; `diversification.ts#settle_energy_contracts:139-148` sums solar only through `clock.day`.
- Fix: use a shared annual weather basis (365-day integral or explicit 8760-equivalent) for both technologies and publish `generationBasis` in tool data.
- Positive regression: day-100 and day-365 settlement of the same wind seed produce identical kWh; solar is documented as annualized.
- Negative regression: settlement timing cannot be used to select the more favourable generation formula.

## F-07 [Medium] `solarMjToday` is not the regime-adjusted signal

- Evidence: `observe-views.ts#buildObservationContext:2295-2303` uses `dailyWeather`, while settlement uses `weatherForRunDay`; wind multipliers (drought 1.05, wet 1.2, heat 0.9, cool 1.15 in `weather.ts#REGIME_SOLAR_WIND`) move cash but not the field readout.
- Fix: project observation weather through `weatherForRunDay` with the run seed and persisted climate.
- Positive regression: wet-regime observed wind/solar values match settlement input within rounding.
- Negative regression: neutral vs wet regimes show the published multiplier ratio in observation.

## F-08 [Medium] Duplicate export tools and misleading opportunity

- Evidence: `diversification.ts#sell_power_export:168-210` and `#settle_power_export:211-244` call the same `settlePowerExport`; `profit-opportunities.ts#sell_power_export:351` advertises `settle_energy_contracts`.
- Fix: keep one public settlement tool and alias the other with a deprecation note; point the opportunity at the actual settlement tool and add a separate `settle_energy_contracts` opportunity when sites are unsettled.
- Positive regression: an agent with a meter sees exactly one advertised enabling tool that settles it.
- Negative regression: selecting the advertised tool posts the 8¢ credit once; a second call returns `NOTHING_TO_SETTLE`.

## F-09 [Medium] Status tools omit decision-critical wind fields

- Evidence: `diversification.ts#get_enterprise_status:360-404` returns raw sites/economics but no condition, floor share, export share or due day; `buildObservation` returns counts only.
- Fix: add per-site `condition`, `capacityKw`, `performanceRatio`, floor/export shares, `settlementDueDay` and `enablingTool`.
- Positive regression: after conversion all wind decision fields are readable from one status call.
- Negative regression: after settlement the tool reports `lastSettledYearIndex` and the export enabling tool with no cash change.

## F-10 [Low] Invariants omit meter and digester seams

- Evidence: `invariants-extra.ts#assertDiversifiedState:230-264` checks site cap/revenue/liability only; `#assertLeverageState:283-295` checks outage/generator but not meter fields.
- Fix: validate non-negative integer/safe meter fields and unique site ids in the hub delegates.
- Positive regression: credited meter passes `runTick`.
- Negative regression: negative `exportMeterKwh` fails with a domain-labelled invariant error.

## F-11 [Low] Fallback solar curve is not anchor-normalized

- Evidence: `diversified-enterprises.ts#energySeasonSolarMjTotal:705-718` uses `8 + 12 sin`, while `weather.ts#clearSkySolarMj:310` normalizes to `AMES_ANCHOR`.
- Fix: reuse the normalized helper in the fallback path.
- Positive regression: fallback total matches the normalized clear-sky total within 1%.
- Negative regression: an absent weather source cannot inflate wind/solar settlement inputs.
