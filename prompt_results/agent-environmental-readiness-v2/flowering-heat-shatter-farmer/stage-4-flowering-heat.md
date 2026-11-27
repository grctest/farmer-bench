# Stage 4 — Flowering heat

**Verdict: The stage-specific factor is live, but its calibrated thresholds are unreachable on the shipped seeds for the main grain crops.** A hot day during flowering could cut grain set; in the example year it never occurs.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` lists `floweringHeatYieldFactor` among calibrated stage factors; `lat.md/weather.md#Climate regimes` says a heat dome is 1-in-6 with a five-hot-day streak gate.

## Traced caller chain

`agronomy.ts:1299-1325` builds `heatGroup = floweringHeatGroup(cropId)`, counts `floweringHotDays` when `tMaxC > heatDomeTriggerC` at night, then calls `floweringHeatYieldFactor(heatGroup.crop, heatGroup.stage, localWeather.tMaxC, floweringHotDays)`; the result multiplies `thermalQuality` (`:1511-1515`). A five-day streak also kills the stand (`:1404-1415`).

## What works (source-verified)

- `FLOWERING_HEAT_RULES` publishes thresholds: corn 35 °C (5–10%/day), soybean 35 °C (3%/day after 4 days), small grain 32 °C (4%/day), sorghum 38 °C (2–4%/day), canola 30 °C, pumpkin 32 °C, sunflower 36 °C (`timing-curves.ts:595-653`).
- `floweringHeatYieldFactor` neutralizes outside the rule stage and below threshold, and applies `(lossPerDayPct/100) × hotDays` otherwise (`timing-curves.ts:656-674`).
- The heat trigger uses `max(HEAT_DOME_TRIGGER_TEMP_C, cropThreshold)` so a heat-tolerant crop's gate is never lowered by the generic dome trigger (`agronomy.ts:1300-1309`).

## What is broken / missing for an AI agent (source-verified / probed / runtime)

- `[runtime-probed]` Seed `"1"` max tMax = **32.8 °C** (day 129); counts ≥30 °C = 23 days, ≥32 = 3, ≥33/35/36/38 = 0. Seeds `"2"`/`"3"` max 33.2/33.6 °C and also 0 days ≥35. Corn, soybean, sorghum and sunflower bloom heat therefore never fires; only canola (30), pumpkin (32) and small grains (32) could, on at most 3 days.
- `[runtime-probed]` best streak of consecutive tMax ≥35 across all three seeds is **0**, so the five-day heat-kill branch (`agronomy.ts:1404-1415`) and the catalogued heat dome never trigger on the shipped seeds.
- `floweringHeatFactor` (`timing-curves.ts:269-280`) is a general 35 °C curve with a 0.5 maximum loss but has no production caller (source scan) — a dead duplicate of the live rule path.

## How to fix

Recalibrate the live grain thresholds into a band that the seeded weather can reach (e.g. corn/soybean 30–32 °C at anthesis) or add a fixed-seed heat scenario that raises tMax into the published band; keep the band test tied to `FLOWERING_HEAT_RULES`. Route or delete `floweringHeatFactor` so only one heat curve is authoritative. Publish the chosen threshold in `FieldObservation` (Stage 1).
