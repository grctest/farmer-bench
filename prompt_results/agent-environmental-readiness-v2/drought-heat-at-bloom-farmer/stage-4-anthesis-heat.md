# Stage 4 — Anthesis heat (drought-heat-at-bloom farmer)

**Purpose.** Does extreme heat during bloom destroy pollination and yield?

## What works

`createAgronomySystem` (`agronomy.ts:752-1641`) computes `floweringHeatYieldFactor(heatGroup.crop, stage, tMaxC, hotDays)` for a flowering stand above its crop threshold (`:1292-1307`), accumulates `floweringHotDays`, and fails the stand with `deathCause='heat'` after `HEAT_DOME_REQUIRED_HOT_DAYS` consecutive hot nights (`:1386-1397`). The factor multiplies `thermalQuality` (`:1493-1497`) and telemetry publishes `floweringHotDays` (`:1446`). `timing-curves.ts#floweringHeatYieldFactor` (`:656`) holds the calibrated stage rules (corn 35 °C at R1–R2, sorghum 38 °C, small grains 32 °C at anthesis). Runtime probe: `floweringHeatYieldFactor('corn','VT_R1',37,3) = 0.775`; `floweringHeatFactor(37,3) = 0.8`. `CALIBRATED_EXTREMES#heat_dome` (35 °C ≥5 July days) gates event probability via `extremeAnnualProbability`/`extremeEnabled` (`events.ts:386-391,500-526`). A failed (heat-killed) stand cannot deliver pollination because `ApiaryPollinationContract` settlement requires a flowering stand (`bees.ts:1468-1491`). `source-verified` + `runtime-probed`; `lat.md/crops.md#Planting timing and weather losses`.

## What is broken / missing

**OPEN F34-01 (HIGH) — anthesis heat-kill gate unreachable on the audit seed.** `HEAT_DOME_REQUIRED_HOT_DAYS = 5` (`events.ts:357`) and the agronomy kill requires five consecutive nights above the crop threshold (`agronomy.ts:1389-1391`). `hotDayStreak` (`events.ts:362`) also needs five consecutive hot days for the rolled event. On the persona's seed-1 year-1 weather the maximum streak falls short of five, so the kill never fires even though yield-level heat loss is live. The heat response exists but the catastrophic arm is unreachable in the audited year. `source-verified`.

**OPEN F34-08 (LOW) — dead legacy curve and stale duplicate file.** `timing-curves.ts#floweringHeatFactor` (`:269`) has no production callers (live path is `floweringHeatYieldFactor`), and `src/farmbench/engine/agronomy.ts.new` is a stale copy still present in `src/`. `source-verified`.

## How to fix

- Lower `HEAT_DOME_REQUIRED_HOT_DAYS` to a reachable streak, or arm the agronomy kill from `heatDomeArmedForYear` (`events.ts:388`) so the calibrated event and the field kill share one trigger.
- Remove the unused `floweringHeatFactor` export and delete `agronomy.ts.new`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Heat yield/kill live; 5-day streak unreachable on seed 1. Governing symbols re-verified in `src/`: `HEAT_DOME_REQUIRED_HOT_DAYS`, `DROUGHT_DEARTH_SEVERITY`, `WET_REGIME_PROBABILITY_MULTIPLIER`. Leading caveat: [High] the 35 C corn flowering-heat threshold is still above the audit seeds' peak tMax and drought desiccation floors at 0.30/0.44.
