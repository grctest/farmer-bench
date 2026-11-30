# Stage 2 — Regime application (drought-heat-at-bloom farmer)

**Purpose.** Does selecting a dry/hot regime actually change daily weather and humidity?

## What works

`applyClimateRegime` (`weather.ts:1118-1199`) mutates `tMinC/tMaxC/precipMm/et0Mm/solarMj/windMs` per regime (drought: +2 °C, precip ×0.35, et0 ×1.25; heat: +4 °C, precip ×0.8) and recomputes `relativeHumidityPct` via `relativeHumidityForDay` when a seed is supplied (`:1190-1197`). `applyClimateRegimeState` (`:1547-1603`) does the same for a persisted state regime. `weatherForRunDay` (`:1611-1648`) is the shared resolution used by agronomy, bees and livestock; a persisted state regime wins over the deterministic per-year regime. `weather.ts#relativeHumidityForDay` (`:416-447`) is live and bounded 30–98%. `source-verified`; `lat.md/weather.md#Climate regimes`.

## What is broken / missing

**OPEN F34-03 (MEDIUM) — catalog-free fallback disagrees with shipped regime order.** `climateRegimeForYear` (`weather.ts:859-875`) draws `uniform(seed,'weather',year,'climate-regime',0)` and, without a catalog, tests drought `<0.12` first, wet `<0.24`, heat `<0.34`, cool `<0.45`, else neutral. The shipped `regimes.json` order is neutral 0.50, drought 0.12, wet 0.10, heat 0.08, cool 0.06, variable 0.04. With a catalog the cumulative loop returns the catalog answer; without one the same draw can yield a different regime (e.g. 0.07 → drought via fallback, neutral via catalog). `source-verified`; committed catalog read.

**No open finding** on whether regimes mutate weather — they do.

## How to fix

Generate the fallback thresholds from `regimes.json` in catalog order (or fail closed without a catalog), so `climateRegimeForYear` is catalog-order-independent. Prefer extracting one `REGIME_ORDER` constant shared by loader and fallback.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `applyClimateRegime` mutates weather/humidity; fallback order disagrees with catalog. Governing symbols re-verified in `src/`: `HEAT_DOME_REQUIRED_HOT_DAYS`, `DROUGHT_DEARTH_SEVERITY`, `WET_REGIME_PROBABILITY_MULTIPLIER`. Leading caveat: [High] the 35 C corn flowering-heat threshold is still above the audit seeds' peak tMax and drought desiccation floors at 0.30/0.44.
