# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified`, `runtime-probed` (fixed seed `1`, plus
seeds `1-5` for the seed-sensitivity table), `doc-derived`. No live model
provider was used.

## Prompt-cited source anchors

| Anchor | File present | Symbol present | Exported | File occurrences in `src/` |
|---|---|---|---:|---:|
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `src/farmbench/engine/weather.ts#DailyWeather` | yes | yes | yes | 50 |
| `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` | yes | yes | yes | 20 |
| `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` | yes | yes | yes | 7 |
| `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | yes | yes | 7 |
| `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | 5 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | yes | 6 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |

Additional symbols verified: `energyKwhForDay`, `energyConversionQuote`,
`energySeasonSolarMjTotal`, `fallbackClearSkySolarMj`,
`ENERGY_SETTLEMENT_DAYS`, `ENERGY_GRID_EXPORT_SHARE`,
`ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_MIN_STAGE_ACRES`,
`ENERGY_METER_PROFILES`, `energyCapacityFactor`, `windResourceMultiplier`,
`powerExportQuoteCents`, `creditPowerExportMeter`, `settlePowerExport`,
`REGIME_SOLAR_WIND`, `clearSkySolarMj`.

## Cited source files

- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/profit-opportunities.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/diversification.ts` — present
- `src/farmbench/tools/registry/profit-levers.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present (`get_weather_forecast` includes `days`; `convert_field_to_energy` uses its hand-written schema; `settle_energy_contracts` has `['action']`)

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/scoring.md` | yes |
| `README.md` | yes |

## Runtime probe log

| # | Probe | Result |
|---|---|---|
| 1 | Seed 1, day 1 `get_observation` | `weather.solarMj=8.9`; `solarAnchorGapMj=-6.4`; `forecastOutlook` p10/p50/p90 present; `diversified.energyQuotes` full-field 40ac at $360k, `affordable:false` |
| 2 | Seed 1 `get_weather_forecast days=7` | target 2: solar 9.3 [8.7, 9.9]; target 3: 8.1 [6.9, 9.3]; `bandDetail: coarse` |
| 3 | Raw daily solar seed 1 | min 5.4 / max 22.1; mean 15.20 vs anchor 15.3 |
| 4 | Raw season solar seeds 1–5 | 5,549 / 5,615 / 5,558 / 5,575 / 5,559 MJ/m² |
| 5 | Year-0 regimes seeds 1–5 | drought / neutral / drought / drought / cool |
| 6 | `get_profit_levers` day 1 | `energy` present, available; no per-field cash/stage condition |
| 7 | `convert_field_to_energy` 1 acre | `OK`; capital 900,000c; annual 120,000c; payback 7.5; navDelta −330,000c; decommission 90,000c |
| 8 | `convert_field_to_energy` 40 acres | `INSUFFICIENT_CASH` (required 36,000,000c; cash 10,000,000c; `minStageAcres:1`) |
| 9 | `get_field_status` before/after conversion | 74 keys; no `energyUse` either time |
| 10 | `get_enterprise_status` day 365 pre-settle | `solarMjToday=10.4`; capacity 12 kW; PR 0.8; floor 0.4; export 0.5; due day 365 |
| 11 | `settle_energy_contracts` day 1 | `NOT_DUE` (`settlementDueDay:365`) |
| 12 | `settle_energy_contracts` day 365 evening | `OK`; solar 6,561.5; kWh 17,497; contracted 8,748; export 8,749; revenue 69,984c |
| 13 | `sell_power_export` | `OK`; 8,749 kWh @ 8c = 69,992c |
| 14 | `settle_energy_contracts` again | `ALREADY_SETTLED` |
| 15 | `settle_energy_contracts` in reflection phase | `PHASE_NOT_ALLOWED` |
| 16 | Seeds 1–5 settlement totals | $1,399.76 / $1,197.84 / $1,406.00 / $1,389.76 / $994.64 |
| 17 | Post-settlement `energyEconomics.solar.paybackYears` | 6.43 (vs 7.5 advisory) |
| 18 | NAV before/after 1-acre conversion and settlement | $221,377 → $216,877 → $219,356.76 (net −$2,020 including unrelated lease proration; energy-only net ≈ −$3,100) |
| 19 | `get_profit_levers` after conversion | `energy` still available |
| 20 | Mid-season proration source check | day 300 credited 18.1% vs actual 13.3% (1.36×); day 330 9.9% vs 6.4% (1.54×) |
| 21 | Full 1,460-tick dispatcher loop | not completed; ~3.06 s per phase in this environment (8 ticks = 24.5 s), so stage boundaries were exercised by deterministic state reconstruction |

## Summary

- Prompt anchors checked: 12; missing: 0; zero-caller: 0; unexported: 0.
- `lat.md` references resolved: 8/8.
- Runtime-probed findings: F-01, F-02, F-04, F-05, F-07, F-08, F-09,
  and (partly) F-03.
- Source-only findings: F-06, F-10, F-11, plus the mid-season proration
  arithmetic for F-03 and the grid-down branch for F-07.
- `datasets/`/`prior/`/`probes/`: none existed; untouched.

## Post-implementation targeted verification (2026-12-30)

Commands were deliberately narrow; full suites, golden regeneration and
repo-wide type/catalog/api checks were not run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/solar-radiation-readiness.test.ts` | **13 pass / 0 fail** (64 expect calls) — covers F-01…F-11, G-02.3, G-04.4 |
| `bun test tests/unit/engine/weather.test.ts` | **29 pass / 0 fail** — forecast/regime/calibration regressions clean |
| `bun test tests/unit/energy-fixes-weather.test.ts tests/unit/energy-fixes-export.test.ts tests/energy-settlement.test.ts tests/unit/engine/diversified-enterprises.test.ts tests/unit/r47-agent3-energy-quote.test.ts tests/unit/engine/enh-forecast-band-uncertainty.test.ts` | **23 pass / 2 fail** — both failures pre-existing and unrelated: `energy-fixes-export` expects `powerExportQuoteCents.creditCents` to ignore `gridDown`, and `diversified-enterprises` expects `INSUFFICIENT_FUNDS` where tool-codes maps to `INSUFFICIENT_CASH` |
| `bunx biome check --write` on the 12 touched source/test files | Formatted; 0 errors after fix (warnings only) |

Post-implementation runtime facts (from the new test file):

- Financed lease at 0 cash: `capitalCents=0`, no structure, no decommission
  liability, `paybackYears=0`, `paybackBasis='catalog'`, settlement revenue
  = `round(kwhGenerated × ENERGY_LEASE_CENTS_PER_KWH)` and terminal NAV
  strictly above keeping the field.
- Staged quote: 40-acre own quote `affordable=false`, `minStageAcres=1`,
  `minCapitalCents=900_000`, `affordableAcres≥1`; 1-acre quote
  `affordable=true`.
- Day-200 install with a synthetic `dailySolarMj(day)=day`: credited
  `46,945` MJ/m² (days 200–365), not the prorated full-year total.
- `settle_energy_contracts` on day 365: returns `exportCreditQuoteCents` and
  `enablingTool='sell_power_export'` when `exportKwh>0`; grid-down settlement
  retains kWh on the meter and reports `gridDown=true` plus
  `exportStrandedKwh>0`, while `settlePowerExport` still refuses `GRID_DOWN`.
- `get_field_status` row now carries `energyUse`, `energySiteId` and
  `energyEnablingTool`; `get_profit_levers` drops `energy` when no field is
  convertible; observation quotes skip converted fields.
- `get_weather_forecast` without `days` returns `OK` with `requestedDays=1`.
- `plant_field` on a converted field returns `FIELD_IS_ENERGY_SITE`.
- `solar-radiation-generation-farmer` lens spec has no `proxy` flag and the
  drought arm prices strictly above the cool arm.
