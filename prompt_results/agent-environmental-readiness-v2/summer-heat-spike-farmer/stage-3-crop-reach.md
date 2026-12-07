# Stage 3 — Crop reach

Question: does the higher maximum temperature change flowering heat loss and final grade on
the affected field?

Verdict: **Functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Settlement caller | `agronomy.ts:1795-1809` | source-verified |
| Yield factor | `floweringHeatYieldFactor` (`src/farmbench/engine/timing-curves.ts:699-717`) | source-verified |
| Rules | `FLOWERING_HEAT_RULES` (`timing-curves.ts`, threshold 32 °C for the cited group, `:690`) | source-verified |
| Temperature source | `localWeather.tMaxC` in agronomy (`agronomy.ts:1800-1807`) | source-verified |
| Local weather | `weatherForField` → `resolveWeatherForDay` includes the spike (`weather.ts:1957-1977`) | source-verified |
| Grade/final value | `computeNav` (`src/farmbench/engine/scoring.ts:777`) via crop valuation | source-verified |

## Per-stage trace

- Tool/schema: no caller input; the field's weather is resolved from seed.
- Registration: agronomy tick per field.
- Handler: `floweringHeatYieldFactor(crop, stage, maxTempC, hotDays)` returns
  `1` outside flowering or below threshold, else `1 - (lossPct/100)*hotDays`.
- Engine mutation: `floweringHeatFactor` multiplies stand yield.
- Night caller: agronomy runs on the tick.
- Persisted state: crop stand / yield loss persists.
- Observation: field status exposes the stand.
- Ledger/NAV: lower yield → lower crop value → lower NAV.
- Evidence class: source-verified.

## Notes

- The prompt cites `src/farmbench/engine/yield.ts#floweringHeatYieldFactor`; the actual owner
  is `timing-curves.ts:699`, imported by `agronomy.ts:132` (F79-2).
- The spike's `tMaxC` uplift (5-9 °C) pushes many summer days above the 32 °C flowering
  threshold, so the reach is real, not marginal.
