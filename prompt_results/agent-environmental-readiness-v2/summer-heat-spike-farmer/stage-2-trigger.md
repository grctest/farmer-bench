# Stage 2 — Trigger (now fixed)

The seeded draw adds the published maximum/minimum uplift only on eligible summer days and reaches realised weather; **source-verified**. This is the prompt's suspected notice-only seam and it no longer reproduces.

## Trace

- `src/farmbench/engine/weather.ts#HEAT_SPIKE_PROBABILITY = 0.05` (`:182`) is consumed at `:1166-1181` in `applyClimateRegime` and `:1568-1583` in `applyClimateRegimeState`.
- Eligibility: `weatherMonthForRunDay(weather.day)` must be 6–8 (`:1166-1168`, `:1568-1570`); trigger is `bernoulli(0.05, seed, 'weather', day, 'heat-spike', 0)`.
- Uplift: `heatSpikeC = 5 + 4*uniform(..., 'heat-spike', 1)` → `tMaxC += heatSpikeC`, `tMinC += heatSpikeC * 0.4` (`:1177-1181`, `:1579-1583`). Humidity is recomputed from the spiked temperatures (`:1190-1197`, `:1592-1599`).
- `src/farmbench/engine/weather.ts#weatherForRunDay:1611-1648` is the single source of truth: it selects `applyClimateRegime` (no persisted regime) or `applyClimateRegimeState` (persisted regime) and is used by agronomy, livestock and labour systems.

## Verdict

**Works.** The spike is seeded, summer-gated and applied to realised tMin/tMax, not merely noticed. Its only residual weakness is that the probability/band are not published (stage 1).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Seeded draw in dailyWeather (:183/:1240) reaches realised temperature; no change this pass.
