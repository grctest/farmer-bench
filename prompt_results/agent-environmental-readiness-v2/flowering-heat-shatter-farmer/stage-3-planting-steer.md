# Stage 3 — Planting steer

## What the agent needs

Planting work orders must shift flowering date so early/late heat exposure changes the yield outcome.

## What works

- Planting day sets `stand.plantingDay` and the GDD origin; changing it shifts the GDD fraction and hence `stageForGdd` (`phenology.ts:433-447`). [source-verified]
- Thermal-time advice exists only as a phantom tool (F-02), so the agent cannot compute the shift through the public surface. [source-verified]

## What is broken or missing

- **F-01 (Critical, upstream):** even if the planting date is shifted, [runtime-probed] seed-1 max tMax is 32.8 °C (day 129), with 0 days ≥35 °C; corn/soybean thresholds are 35 °C (`FLOWERING_HEAT_RULES`, `timing-curves.ts:595-653`). Steering cannot change a yield outcome when the hot window never occurs. Sensitive alternatives exist: canola threshold 30 °C (probe 31 °C → factor 0.92) and pumpkin/small grain 32 °C. [source-verified][runtime-probed]

## How to fix

Recalibrate grain thresholds to a reachable band (30–32 °C) or add a fixed-seed heat scenario/tool; then prove a planting-date shift changes flowering heat exposure.

## Renewal (current source)

Stage remains blocked upstream: planting date still shifts GDD/stage, but corn/soybean 35 °C thresholds are unreachable on the audited seeds (F1), and the only thermal-advice tool is a fallback phantom (F3), so no yield outcome changes with steering.
