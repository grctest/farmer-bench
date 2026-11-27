# Stage 2 — Regime application (drought-heat at bloom)

**Intent.** Selecting a dry/hot regime must actually change daily weather and humidity (`lat.md/weather.md#Climate regimes`).

**Source-verified chain.** `createClimateSystem` enables the work-window seam and rolls `advanceClimateState` (`weather.ts:1011, 1081`). `climateRegimeForYear` (`:837`) draws from the catalog (`regimes.json`: drought 0.12, heat 0.08); `weatherForRunDay` (`:1586`) resolves the persisted regime via `applyClimateRegimeState` (`:1522`) or, absent a regime, `applyClimateRegime` (`:1104`). Drought: `precip×0.35, tMax+2, et0×1.25, solar×1.15`; heat: `tMax+4, precip×0.8`; both recompute RH with `relativeHumidityForDay` (`:413, 1176-1183, 1567-1574`). `REGIME_SOLAR_WIND:1626` adds drought/heat solar-wind multipliers. `climateToWeatherRegime` (`:864`) maps drought→dry, heat→normal (so a `heat` climate regime is *not* a dry regime).

**Runtime probe (pure functions).** Seed 1 max tMax: neutral 39 °C, drought 41 °C, heat 43 °C; days ≥35 °C: 7/7/17. Regimes are physically live.

**Finding (Medium) — fallback/authority divergence.** The no-catalog branch of `climateRegimeForYear` (`weather.ts:856-860`) uses thresholds `<0.12 drought, <0.24 wet, <0.34 heat`, while the catalog iterates in order neutral 0.50 → drought 0.12 → wet 0.10 → heat 0.08. The same draw therefore yields different regimes: seed 1 (0.0715) is `drought` without a catalog but `neutral` with it. This misleads source-only probes and any run lacking a catalog. **Fix:** derive fallback thresholds from the same cumulative catalog order, or require the catalog.

**Verdict:** regimes mutate weather and humidity as intended; only the fallback mapping is inconsistent.
