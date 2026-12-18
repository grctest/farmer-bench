# Stage 2 — Trigger: does the seeded draw reach realised temperature?

**Question (prompt §3.2):** does the seeded draw add the published maximum and minimum uplift only on eligible summer days?

**Answer: WORKS.** A single seeded draw adds +5…+9 °C to `tMaxC` and 40% of that to `tMinC`, gated to June–August, and is applied exactly once on the live read path. Two calibration gaps remain: the draw is regime-blind and cannot be switched off.

## What works (source-verified)

- `src/farmbench/engine/weather.ts#heatSpikeUpliftC` (`:1374–1385`) is the single draw owner:
  - `weatherMonthForRunDay(day)` (`weather.ts:271–274`) maps run days to calendar months via `calendarDateFromRunDay`. With the crop year starting in March, `month >= 6 && month <= 8` is June–August (run days ~93–245).
  - `bernoulli(HEAT_SPIKE_PROBABILITY, seed, 'weather', day, 'heat-spike', 0)` — 0.05 per eligible day (`weather.ts:263`).
  - magnitude `HEAT_SPIKE_MIN_UPLIFT_C + (MAX - MIN) * uniform(seed, 'weather', day, 'heat-spike', 1)` = 5…9 °C (`:265–267`), else 0.
  - The draw is stream-addressed and replay-stable (`lat.md/design-decisions.md#Determinism first`; `src/farmbench/core/rng.ts#uniform`).
- `src/farmbench/engine/weather.ts#applyClimateRegime` (`:1388–1455`) adds the uplift to the regime-adjusted day: `tMaxC += heatSpikeC` and `tMinC += heatSpikeC * 0.4` (`:1435–1437`), rounds to 0.1 °C and recomputes `relativeHumidityPct` from the uplifted temperatures when a seed is present (`:1446–1453`).
- `src/farmbench/engine/weather.ts#applyClimateRegimeState` (`:1954–1994`) applies the same uplift to the persisted-regime path: `tMinC + appliedDelta*0.5 + heatSpikeC*0.4`, `tMaxC + appliedDelta + heatSpikeC` (`:1974–1976`).
- Exactly one applier runs per read: `resolveWeatherForDay` (`:2052–2085`) branches on whether `regime` is present — `applyClimateRegime` (no persisted regime) **or** `applyClimateRegimeState` (persisted regime) — then applies storm gust once and, for settlement callers, the heat-dome uplift once (`:2098–2121`). `weatherForRunDay` (`:2034–2050`) and `weatherForStateRead` (`:2125–2163`) both delegate to it. The named extreme and the routine spike therefore do not double-apply on the live path.
- `validateDailyWeather` (`:558`) still runs inside `dailyWeather`; the post-regime uplift is bounded by construction (≤9 °C).

## What is broken / missing

1. **Regime-blind probability (M1).** `heatSpikeUpliftC` always uses the constant `HEAT_SPIKE_PROBABILITY = 0.05` regardless of `climateRegimeForYear` (`weather.ts:1025–1079`) or `state.climate.regime.kind`. A catalog `heat` regime (8% of the annual draw, `lat.md/weather.md#Climate regimes`) does not raise the odds of a spike at all. The published band (`lat.md/weather.md#Daily weather` metadata; `observe-views.ts:1070`) is likewise constant. The prompt's "Current implementation notes" list this as a remaining high-priority caveat; source confirms it.
2. **No run-config toggle (L1).** `src/farmbench/engine/run-config.ts` contains no `heatSpike*` key (grep: no matches). A controlled spike/no-spike comparison cannot be configured; see stage 5.
3. **Spike does not feed ET / soil water (L4).** The heat-dome path explicitly raises `et0Mm` by `meanDeltaC / 5` (`weather.ts:2109–2115`), but `applyClimateRegime` and `applyClimateRegimeState` leave `et0Mm` unchanged after adding the routine spike. On a spike day the air is hotter but the ET/soil-water channel does not see it, so a spike-driven water stress cannot compound the flowering heat loss. (`heat` *regime* years do multiply et0 by 1.3 at `:1420`, so this is specific to the per-day spike.)
4. **Latent double-application risk.** The comment at `weather.ts:1371–1372` says the draw is "shared by both regime appliers so chaining them can never apply the uplift twice", but both appliers call it (`:1435`, `:1974`). Today `resolveWeatherForDay` guarantees mutual exclusion; any future caller that chains the two would double the uplift. Not a current defect, but the documented invariant is weaker than claimed.

## Fix (exact symbols)

- **M1:** in `weather.ts#heatSpikeUpliftC`, accept the resolved regime (`ClimateRegime`/`ClimateState.regime.kind`) and scale the Bernoulli p, e.g. `p = HEAT_SPIKE_PROBABILITY * (kind === 'heat' ? HEAT_REGIME_SPIKE_FACTOR : kind === 'drought' ? DROUGHT_REGIME_SPIKE_FACTOR : 1)`, with published constants and a `climateRegimeForYear`-consistent basis; pass the regime from `resolveWeatherForDay` (`:2061–2085`) into both appliers.
- **L1:** add `heatSpikeDisabled?: boolean` to `src/farmbench/engine/run-config.ts#resolveRunConfig`/`RunConfigSelection` and short-circuit `heatSpikeUpliftC` when set; stamp it via `applyRunConfigToState` so the counterfactual is provenance-visible.
- **L4:** in `applyClimateRegime` (`:1435–1443`) and `applyClimateRegimeState` (`:1974–1982`), mirror the dome path: after computing the uplift, add `((heatSpikeC + heatSpikeC*0.4)/2)/5` to `et0Mm` before rounding, so soil-water stress and flowering ET share the same temperature truth.
- Publish any changed constants through `observe-views.ts#spikeProbabilityBand` rather than new literals (see stage 1, M2).

## Docs / source cited

`lat.md/weather.md#Daily weather`, `#Climate regimes`; `lat.md/design-decisions.md#Determinism first`; `lat.md/catalog.md#Run configuration`; `src/farmbench/engine/weather.ts:263–274, 419–508, 1025–1079, 1374–1455, 1954–1994, 2052–2163`; `src/farmbench/engine/run-config.ts` (no spike symbol); `src/farmbench/engine/observe-views.ts:1070–1078, 2336–2344`.
