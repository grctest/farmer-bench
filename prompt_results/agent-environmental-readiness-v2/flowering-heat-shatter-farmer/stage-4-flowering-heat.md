# Stage 4 — Flowering heat

## What the agent needs

A hot day during flowering must cut grain set through a stage-specific factor, and be fatal at extreme heat.

## What works

- `FLOWERING_HEAT_RULES` (`timing-curves.ts:595-653`) publishes calibrated thresholds/loss bands; `floweringHeatYieldFactor` (`:656-674`) applies them only at the rule stage above the threshold. [source-verified]
- Agronomy computes `floweringHeatFactor` from `floweringHotDays` above `heatDomeTriggerC` (max of generic 35 °C and the crop threshold) and can heat-kill a flowering stand after ≥5 consecutive hot days (`agronomy.ts:1281-1307,1386-1397`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Planting timing and weather losses`, `lat.md/weather.md#Weather and climate#Climate regimes`. [source-verified]

## What is broken or missing

- **F-01 (Critical):** [runtime-probed] 0 days ≥35 °C on seeds 1–3 (max 32.8/33.2/33.6 °C); `floweringHeatFactor(35,3) = 1` (strict `maxTempC < 35` neutral), so the anthesis-heat edge has zero variance for corn/soybean in the example year. [source-verified]
- **F-04 (Low):** `floweringHeatFactor` (`timing-curves.ts:269-280`) is a second, unused curve; the production path uses `floweringHeatYieldFactor`. [source-verified]

## How to fix

Recalibrate or inject heat; collapse to one curve and publish the applied factor in telemetry.

## Renewal (current source)

Stage is mechanically live but inert on the audit seeds: `floweringHeatYieldFactor` (`timing-curves.ts:676`) and heat-kill (`agronomy.ts:1411`) are wired, yet no day reaches the 35 °C grain cutoff (F1). The dead `floweringHeatFactor` alias remains (F5).
