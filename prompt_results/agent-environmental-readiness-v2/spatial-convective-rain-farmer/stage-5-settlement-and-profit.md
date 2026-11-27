# Stage 5 — Settlement and profit

**Verdict: SETTLEMENT IS CELL-SPECIFIC; CORRELATION PROFIT IS NOT DEMONSTRATED.**

- Harvest settlement uses each field's own stand and `cumulativeQuality` (`src/farmbench/engine/crop-completion.ts:945-953, 2160-2171`), whose water channel was fed by cell-specific weather (`agronomy.ts:786-791` → `weatherForField` → `fieldWeather`). There is no single farm-wide rain value, so correlated exposure is not cosmetic in the yield ledger.
- `weatherForRunDay` (`:1586-1623`) is the shared regional truth, and `weatherForField` (`:803-829`) layers per-field rain on it — the doc's "identical inputs, identical weather" claim (`lat.md/crops.md#Crop development`).
- **Gap:** no published fixed-seed season compares a concentrated vs diversified field footprint. `docs/reference/scripted-year-baseline.json` seed 1 is unprofitable (`profitCents: -20105289`); root `README.md:3-5` disclaims it as an AI evaluation. **Source-verified from committed artifacts; no runtime probe run here.**
- **Gap:** `spatialCorrelationPasses` (`calibrated-weather.ts:254-263`, temperature/solar floors 0.98) checks a target but is not called in production, so calibration compliance is not asserted at settlement.

Design intent: `lat.md/crops.md#Yield and harvest`; `lat.md/design-decisions.md#Comparability contracts`.
