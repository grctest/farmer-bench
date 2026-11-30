# Findings and fixes — solar-radiation generation farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Published weather seed, Ames-anchored fallback, `acres` schema and real conversion/settlement are resolved. Six findings remain (1 high, 3 medium, 2 low): the profit lens is a 1-day availability proxy, payback ignores metered output, and mid-season calls settle a full year.

## Open findings (6)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens is a 1-day power/NAV proxy that never settles solar | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts#powerLens:525-559`; `scenario-library.ts:795` |
| F-02 | MEDIUM | Payback/NAV delta ignore metered output and structure condition | `[source-verified]` + `[runtime-probed]` | `engine/diversified-enterprises.ts#energyPaybackYears`; `#energyNavDeltaCentsPerAcre` |
| F-03 | MEDIUM | Settlement integrates a whole year whenever called mid-season | `[source-verified]` | `engine/diversified-enterprises.ts` `ENERGY_SETTLEMENT_DAYS`/`settleEnergyContracts` |
| F-04 | MEDIUM | Regime-adjusted solar has no published anchor gap | `[source-verified]` | `engine/weather.ts#REGIME_SOLAR_WIND`; `#amesSolarAnchorGapForRun` (no caller) |
| F-05 | LOW | `sell_power_export` opportunity advertises the wrong tool | `[source-verified]` | `engine/profit-opportunities.ts`; `tools/registry/diversification.ts` |
| F-06 | LOW | Duplicated clear-sky mean constant | `[source-verified]` | `engine/weather.ts`; `engine/diversified-enterprises.ts` |

### F-01 — HIGH — 1-day proxy, not a settlement season

`powerLens` backs id `solar-radiation-generation-farmer` with `availabilityFactor` 1 vs 0.5 but never calls `convert_field_to_energy` or `settle_energy_contracts`; `scenario-library.ts` defaults to a 1-day horizon and no override is passed. The committed row is a 1-day power/NAV proxy.
**Fix:** add a `solar_year` driver calling both tools on seeds 1/2/3 over 365 days with contrasting solar series and publish realized settlement cash/NAV; label the row `proxy: true`.
**Regression scenarios:** positive — a high-radiation season settles more cash than a low one; negative — only a static availability factor differs.

### F-02 — MEDIUM — Payback ignores metered output

`energyPaybackYears`/`energyNavDeltaCentsPerAcre` are pure constants; settlement writes `lastSettledKwhGenerated`/`lastSettledConditionFactor` but neither helper reads them. Probe: `energyPaybackYears('solar') === 7.5` regardless of kWh.
**Fix:** add `realizedEnergyPaybackYears(state, technology)` and a condition-aware `energyNavDeltaCents`, published in `get_enterprise_status`.
**Regression scenarios:** positive — a derated structure shows longer payback; negative — payback is identical across metered outputs.

### F-03 — MEDIUM — Full-year integration on mid-season calls

`ENERGY_SETTLEMENT_DAYS = 365`; `settleEnergyContracts` uses the full-year solar total irrespective of `clock.day`, and the weather seam has no `settledThroughDay`.
**Fix:** add `settledThroughDay`, derive the day count from `clock.day`, and stamp it in the result.
**Regression scenarios:** positive — a day-100 call settles 100 days; negative — it settles all 365 days.

### F-04 — MEDIUM — Regime anchor gap unpublished

`REGIME_SOLAR_WIND` applies regime multipliers to solar; observation publishes only a neutral Ames gap, and `amesSolarAnchorGapForRun` has no caller.
**Fix:** publish `regimeSolarMultiplier` and the season gap in the weather view and wire the helper into `buildObservation`.
**Regression scenarios:** positive — the agent sees whether a high reading is weather- or regime-driven; negative — regime effects are invisible.

### F-05 — LOW — Wrong advertised tool

`profit-opportunities.ts` sets `tool: 'settle_energy_contracts'` for `sell_power_export`, while metered export tools are registered as `sell_power_export`/`settle_power_export`.
**Fix:** set `tool: 'settle_power_export'` and add a test resolving every advertised tool id.
**Regression scenarios:** positive — following the opportunity reaches metered export; negative — it reaches flat contract settlement.

### F-06 — LOW — Duplicated constant

`CLEAR_SKY_SOLAR_MEAN_MJ` is private in both `weather.ts` and `diversified-enterprises.ts`, synchronised only by a comment.
**Fix:** export from `calibrated-weather.ts` and import in both modules.
**Regression scenarios:** positive — one constant authority; negative — the fallback depends on two copies drifting.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Weather seed unpublished / flat revenue | RESOLVED `[source-verified]` | `run-config.ts#publishWeatherSeed` → `facade.ts#createRun`; settlement consumes via `energyWeatherSeedForState` |
| Unanchored fallback | RESOLVED `[source-verified]` | `diversified-enterprises.ts:719-725` anchor-normalised; `AMES_ANCHOR` consumed by the generator |
| Missing `acres` schema | RESOLVED `[source-verified]` | hand-written conversion schema includes `acres` |
| Unused `AMES_ANCHOR` | RESOLVED `[source-verified]` | consumed by the live generator and fallback |

## Evidence chain (no fix needed)

Conversion and settlement are real ledger/state mutations; solar is generated per seed/day with confidence-banded forecasts (`weather.ts#dailyWeather`, `#forecastWeatherWithConfidence`); `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` is live. No live provider or full suite was run.
