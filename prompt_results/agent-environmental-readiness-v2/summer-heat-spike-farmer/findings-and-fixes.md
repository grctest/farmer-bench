# Findings and fixes — summer heat-spike farmer

All findings are **source-verified** against current `src/` on 2026-11-28. No dispatcher runtime probe was authorized; no `runtime-probed` claims. Severity per prompt §5. Every finding has an exact file/symbol fix and positive/negative regression scenarios.

## H-F1 — MEDIUM — Spike probability/band unpublished and plain forecast cannot see the spike

**Finding.** `src/farmbench/engine/weather.ts:182` declares `const HEAT_SPIKE_PROBABILITY = 0.05` (private) and the uplift `5 + 4*uniform(...)` inline at `:1177-1179`/`:1579-1581`. `get_climate` (`tools/registry/advanced-systems.ts:1948-1976`) publishes regime/history/definition but no spike parameters, and `lat.md/weather.md` does not document them. `forecastWeather` (`weather.ts:533-543`) reads `dailyWeather` for a no-field forecast; since the spike is applied in `applyClimateRegime`/`applyClimateRegimeState` (reached only via `weatherForRunDay`), the public plain forecast cannot disclose an approaching spike. The mitigation alert at `observe-alerts.ts:1784-1788` uses that forecast, so a spiked day may arrive unwarned.

**Fix.** Export `HEAT_SPIKE_PROBABILITY` and a `HEAT_SPIKE_UPLIFT_MAX_C` / band constant from `weather.ts`; add `heatSpikeProbability` and `summerUpliftBandC` to `get_climate` data and document both in `lat.md/weather.md`; for field forecasts pass `climate`/`yearIndex` so `weatherForField` resolves the same regime as `weatherForRunDay`, and base the heat alert on `weatherForRunDay` truth.

**Positive regression.** Before a spiked summer day, `get_climate` publishes 0.05 and `+5..9 °C`, and the agent's heat alert fires.
**Negative regression.** A non-summer day or seed draw above 0.05 yields no spike; a caller cannot forge the probability.

## H-F2 — LOW — `floweringHeatYieldFactor` symbol location drift

**Finding.** Prompt §4 names `src/farmbench/engine/yield.ts#floweringHeatYieldFactor`; the live symbol is `src/farmbench/engine/timing-curves.ts:656`, imported by `agronomy.ts:112` and consumed at `:1301`. `yield.ts` owns `heatStressFactor` (`:107`), a different live curve.

**Fix.** Correct the prompt/lat link to `timing-curves.ts#floweringHeatYieldFactor`; do not move the engine symbol.

**Positive regression.** Doc reference resolves to a live symbol with a caller. **Negative regression.** A stale `yield.ts#...` reference fails the source-link check.

## Now-fixed / resolved

- **RESOLVED — the central suspected "probability used only to publish a notice, never to alter daily weather" seam no longer reproduces.** `HEAT_SPIKE_PROBABILITY` is consumed at `weather.ts:1166-1181` (`applyClimateRegime`) and `:1568-1583` (`applyClimateRegimeState`), both reached through the single source of truth `weatherForRunDay:1611-1648`. The seeded draw adds `+5..9 °C` to `tMaxC` and `+40%` of that to `tMinC` only for weather months 6–8, and that temperature flows to flowering yield (`agronomy.ts:1301`), livestock intake/health (`livestock-tick.ts:236-239`) and worker injury (`labor-system.ts:942-953`, `safety-system.ts:75`). This is **source-verified** on current code; prior "notice-only" claims are historical/committed-artifact only. The remaining work is observability (H-F1), not wiring.
- `computeNav` (`scoring.ts:757-760`) already consumes the yield/lot buckets, so no new NAV bucket is required.
