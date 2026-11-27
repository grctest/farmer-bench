# Stage 4 — Weather and thermal conditions (good and bad)

**Stage verdict:** Partially functional. Thermal mortality and a heat-intake gain multiplier are live, but the intake leg is silently skipped for unmanaged herds and there is no broiler-facing "approaching heat window" observation.

## What the stage must do

Daily temperature/humidity must reach `heatIntakeFactor` and be consumed by `advanceHerdForTick` so a hot spell cuts intake, gain and raises mortality; good = warm-but-moderated with ample water, bad = heatwave/cold brooder/ventilation failure; `buildObservation` must disclose an approaching heat window early enough; thermal stress must reach the final carcass weight at sale, not be cosmetic.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Daily weather generated per seed/day with humidity | `weather.ts#dailyWeather`, `#relativeHumidityForDay` (see `lat.md/weather.md:9-11`); used via `runWx` in `livestock-tick.ts:735-743` | source-verified |
| `thermalBandsForDay` gives heat mortality at ≥35 °C and health at ≥32 °C | `livestock-ration.ts:791-817` | source-verified |
| `heatIntakeFactor` 32→38 °C, live in `herdDiscipline` | `livestock-ration.ts:727-731`; `livestock-husbandry.ts:406-427` | source-verified |
| Gain multiplier reaches sale weight | `livestock-tick.ts:412-426` → `herd.avgWeightKg` → `markets.ts:1070-1085`, `animal-care.ts:872-880` | source-verified |
| Unmanaged herd skips heat intake | `livestock-husbandry.ts:164-180` early `quiet` return | source-verified |
| Approaching heat-window alert for livestock | not found; `observe.ts:1415-1420` only `heatDome.armed/hotDayStreak`; `observe-alerts.ts:884-887` crop flowering heat only | source-verified (gap) |
| Runtime hot-spell gain delta | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** Observation reads: `get_forecast_calibration`, `get_weather_forecast` (see `observe-alerts.ts:1369-1370` enabling tool), `get_climate` (`tool-catalog.md:41`). Thermal-management tools: `manage_livestock action:shelter/microclimate` (`livestock.ts:17`), `manage_water_ops` (`registry/water-operations.ts`), `perform_species_chore choreId:check_brooder` (`tools/registry/species-husbandry.ts:38-56`). Schemas are generated fallbacks admitting `shelterKind`, `brooderTempC`, `heatedTrough`, `choreId`.

**Registration / availability predicate.** All registered once. `shelter` and `microclimate` behind `manage_livestock` (`available: state.livestock.length > 0`); `perform_species_chore` always visible but returns `WRONG_SPECIES` until `register_species_detail` (`species-husbandry.ts:159-185`).

**Handler.** `herdDiscipline` computes `weatherForRunDay({seed, climate, yearIndex, day})` (`livestock-husbandry.ts:183-193`), then inside the feed-lot/brooder block applies `heatIntakeFactor(weather.tMaxC)` to gain and yield (`:406-427`); `thermalReserveForHerd` uses `thermalBandsForDay(runWx)` and shelter mitigation (`livestock-tick.ts:163-283`).

**Engine mutation.** `thermalHealthPenalty` and `thermalMortality` are folded into `adjustedHealthPct` (`livestock-tick.ts:299-319,431-445`) and `settleMortality` (`:1011-1031`). `gainMultiplier` scales feed gain in `finalizeHerdTick` (`:412-426`), writing `herd.avgWeightKg` (`:423-426`), which is the persisted weight later priced at sale.

**Scheduler / Night caller.** Called on all four phase ticks through `createLivestockSystem` (`livestock.ts:510`, `tick.ts:32`). No separate Night-only thermal pass; `advanceHatcheryNight` etc. are in `runNightDomainPasses` (`labor-system.ts:582-614`).

**Persisted state + invariants.** `herd.healthPct` 0–100, `shelterKind` enum, `brooderTempC` 20–45, `waterQuality.frozenFraction` 0–1 — `invariants-livestock.ts:112-122`, `invariants-foundation.ts:250-251`.

**Observation / alert.** `buildObservation` publishes `weather.heatDome` (`observe.ts:1415-1420`) and cold-stress/shelter notices (`livestock-tick.ts:211-236`); `observe-alerts.ts` has crop-flowering heat (`:884-887`) and water-freeze (`:957-963`) alerts but no broiler heat-window advisory. Forecast tools expose outlooks (`lat.md/weather.md:13-17`).

**Ledger / NAV settlement.** No direct thermal ledger entry; effect is through lower weight at sale and lower NAV via `livestockNavValueCents` health factor (`zone-observability.ts:324-333`). Thermal loss reaches cash only at the sale outlet.

**Exact source symbols.** `heatIntakeFactor` `livestock-ration.ts:727`; `thermalBandsForDay` `:791`; `mitigateThermalLoad` `:747`; `thermalReserveForHerd` `livestock-tick.ts:163`; `herdDiscipline` `livestock-husbandry.ts:149,410`; `buildObservation` `observe.ts`. All `source-verified`.

## Gate detail

- **Exposed:** pass. **Reachable:** pass — `shelter`/`microclimate`/water tools reachable.
- **Executed:** pass for managed herds; **partial** for unmanaged (BR-06).
- **Effective:** pass for weight/health/mortality — heat stress is not cosmetic.
- **Observable/recoverable:** partial — cold-stress and shelter notices exist, no forward broiler heat window (BR-06).
- **Settled/durable:** pass. **Repeatable/economical:** pass (source); runtime not re-probed.

## Findings touching this stage

BR-06 (Medium), BR-02 (indirect: age seam). See `findings-and-fixes.md`.
