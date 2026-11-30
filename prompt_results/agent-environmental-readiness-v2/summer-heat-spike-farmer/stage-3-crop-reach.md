# Stage 3 — Crop reach

Higher realised maximum temperature changes flowering heat loss and final yield; **source-verified**.

## Trace

- `src/farmbench/engine/agronomy.ts:762-770` resolves `weather = weatherForRunDay(...)` once per field pass as `localWeather` (`:830`).
- At `:1285-1308`, for a field at `stage === 'flowering'` and `localWeather.tMaxC > heatDomeTriggerC`, `floweringHotDays` increments (night only) and `floweringHeatFactor = floweringHeatYieldFactor(crop, stage, localWeather.tMaxC, floweringHotDays)` is computed and fed into cumulative quality/grade.
- `floweringHeatYieldFactor` is defined at `src/farmbench/engine/timing-curves.ts:656` (imported by `agronomy.ts:112`), **not** in `yield.ts` as the prompt states — see H-F2. A separate crop heat curve `src/farmbench/engine/yield.ts#heatStressFactor:107-116` also uses `localWeather.tMaxC` at `agronomy.ts:1103`.
- `scoring.ts#computeNav` consumes the resulting lots/growing bucket (`scoring.ts:540-540,608-614`).

## Verdict

**Works (source).** The spike's temperature uplift reaches flowering yield loss and, through harvest lots, NAV. No runtime claim is made.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: floweringHeatYieldFactor is live at agronomy.ts:1411; stale citation (Low) remains open.
