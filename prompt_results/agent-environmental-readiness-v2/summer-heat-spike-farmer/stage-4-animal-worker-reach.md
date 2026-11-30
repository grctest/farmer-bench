# Stage 4 — Animal and worker reach

The spike raises livestock heat load through intake/health and worker injury risk through the documented 32 °C band, with a live mitigation alert; **source-verified**.

## Trace

- `src/farmbench/engine/livestock.ts:377` computes `runWx = weatherForRunDay(...)` and passes it to the tick (`:496`), so `runWx.tMaxC` includes the spike.
- `src/farmbench/engine/livestock-tick.ts:184-239` derives `thermalBandsForDay`, cold/heat stress and consumes `heatIntakeFactor(runWx.tMaxC, runWx.relativeHumidityPct)` (`:236-239`), applying a health penalty at `tMaxC >= 32` (`:230`); `livestock-depth.ts:276` publishes `heatStressIndex(HEAT_STRESS_TEMP_C, rh)` into observation.
- Worker safety: `src/farmbench/engine/labor-system.ts:935-953` resolves Night weather via `weatherForRunDay` and sets `heatFactor = heatInjuryFactor(nightWeather.tMaxC)`; `safety-system.ts#heatInjuryFactor:75` = `1 + max(0, tMaxC - 32) * 0.08`, multiplied into the injury roll at `labor-system.ts:217-220`.
- Enabling mitigation is observable: `observe-alerts.ts:1784-1788` warns when forecast `tMaxC >= 32` and names `manage_livestock action:microclimate` + `manage_water_ops`. Note the alert uses the plain forecast (stage 1 gap), so a spiked day may not be pre-warned.

## Verdict

**Works in source.** Temperature reaches animal intake/health and worker risk, and a mitigation tool is named. The only weakness is that the pre-warning forecast path lacks the spike (H-F1).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Animal and worker reach via livestock-tick.ts and labor-system.ts is live.
