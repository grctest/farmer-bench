# Stage 2 — Regime application (drought-heat at bloom)

**Intent.** `applyClimateRegime` should make a dry/hot regime actually change daily weather and nectar drivers (`lat.md/weather.md#Climate regimes`).

**Source-verified chain [S].** `weather.ts#applyClimateRegime:1104-1185` mutates tMin/tMax/precip/et0/solar/wind per regime (drought +2 °C, ×0.35 precip; heat +4 °C, ×0.8 precip) and recomputes `relativeHumidityPct` via `#relativeHumidityForDay:413`. `#applyClimateRegimeState:1522-1605` applies persisted regime deltas with severity scaling. `weatherForRunDay:1586` is the single resolver used by agronomy and apiary systems, so regime weather is genuinely consumed, not cosmetic.

**Runtime probe [R].** Seed 1 year 1: max tMax = 39 °C neutral, 40.5 °C drought, 41.5 °C heat; days >35 °C = 7 / 7 / 11 respectively — regime selection changes weather.

**Findings.**
- **Medium (F34-03) [S]/[R]** — no-catalog fallback in `climateRegimeForYear` (`weather.ts:856-860`) is ordered drought-first while `regimes.json` is neutral-first; seed-1 draw 0.0715 resolves differently with vs without the catalog. **Fix:** derive fallback thresholds from the catalog order.

**Resolved (verified, no longer a finding):** regime selection mutates weather and humidity — previously reported as fixed, confirmed still live.
