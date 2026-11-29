# Findings and fixes — heavy-rain crusting farmer (re-run against current source)

Severity-ranked. No fix was applied. Evidence labels: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact. Scope excludes fertility, irrigation, pest, marketing and succession except where a crust/replant decision changes them.

## Current findings

### F1 — Medium [S][R] Morning crust-loss read is one phase behind settlement
`get_replant_advice` computes `crustLoss` from `field.rainMmLast48h` (`src/farmbench/tools/registry/observability.ts:2485-2490`), but those accumulators are written only at night (`src/farmbench/engine/agronomy.ts:1042-1044`). The engine computes `crustRain48hMm` from `rainMmLast24h + dayRainMm` with a stand fallback (`src/farmbench/engine/crop-zones.ts:1438-1451`). Runtime probe with a planted corn stand (`crustRain48hMm=10`, stale `rainMmLast48h=10`, 50 mm new rain) returned tool `crustLossPct=0` versus engine `crustRain48hMm=60`, 30.5% loss and 22,240 emerged plants. An agent deciding in the morning sees no crust event. **Fix:** publish the engine's derived `crustRain48hMm` in `FieldObservation` and have the tool read it; keep one derivation for both the alert and settlement.

### F2 — Low [S] Rolling recovery can exceed the prior emerged stand near total loss
`src/farmbench/engine/crop-operations.ts:1687-1696` divides by `Math.max(0.01, 1 - oldLossPct / 100)` with no upper clamp on `recoveredEmerged`. A 100% old loss can inflate the recovered population above the stand target. **Fix:** cap `recoveredEmerged` at `stand.targetPlantsPerAcre` and add a boundary test; no runtime failure observed.

## Now fixed since the previous audit (no longer reproducing)

- **Former F1 — field-level plant refused a crust-thinned stand:** RESOLVED. `src/farmbench/tools/registry-work-order-planting.ts:592-593` accepts `replantRecommended === true` as well as `stage === 'failed'`, retaining `REPLANT_REQUIRED` economics (`:611`) and `replant: true`. [S]
- **Former F2 — replant advice used run-day rather than January day-of-year:** RESOLVED. `observability.ts:2479-2483` converts with `janDayOfYearFromRunDay(plantingDay)`, matching `crop-zones.ts:1475`. [S]
- **Former F2 (texture) — live crust curve hard-coded loam:** RESOLVED for the live path. `crop-zones.ts:1450` passes `field.soil.texture`; `timing-curves.ts#crustingStandFactor:227-239` is now documented as a deprecated advisory alias with no production caller. [S]
- **Visibility:** crust/replant alerts carry `enablingTool: 'get_replant_advice'` (`src/farmbench/engine/observe-alerts.ts:997-1008`), and `buildObservation` exposes stand crust state (`observe-views.ts:1777-1785`). [S]

## Verified working (not findings)

Seeded crusting-intensity rain (seed 1: max 46 mm/day, 4 days ≥25 mm) [R]; calibrated `crustingEmergenceLossFraction` (25 mm threshold, 20–35% on loam/clay-loam, 0 on sand) consumed by `cropWeatherStress` [S][R]; trafficability blocks work (`soil.ts#isTrafficable:631`); crust loss feeds emerged population and yield telemetry (`agronomy.ts:1431-1445`); both replant paths charge a second seed; no live provider, golden or reference artifact was regenerated [A].
