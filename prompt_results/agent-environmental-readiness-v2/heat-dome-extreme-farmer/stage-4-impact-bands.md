# Stage 4 — Impact bands

## What the agent needs

Magnitude bands must map to real stress on development, flowering and yield rather than a notice-only message.

## What works

- `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay') = 0.075` is now published by `get_extreme_outlook` (`tools/registry/events.ts:137-140`) — the stale "impact bands cosmetic at the tool layer" gap is partially resolved. [source-verified]
- Agronomy has a real heat-kill path after ≥5 consecutive hot days at flowering (`agronomy.ts:1386-1397`) and `floweringHeatYieldFactor` applies per-day loss. [source-verified]
- Docs: `lat.md/events-markets.md#Markets and risks#Events`, `lat.md/crops.md#Crops and soil#Planting timing and weather losses`. [source-verified]

## What is broken or missing

- **D-03 (High):** the dome severity midpoint is not wired into the crop stress path: agronomy uses `FLOWERING_HEAT_RULES` and local `tMaxC`, not `extremeSeverityMidpoint` or dome-window state. [source-verified] Arming a `heat_dome` event alone does not change weather, so it cannot add the 7.5%/day pollination loss. [source-verified]

## How to fix

Pass the dome severity midpoint into the flowering-heat multiplier inside an active dome window, with a single-writer guard against double-counting.

## Renewal (current source)

Stage is fully functional: `agronomy.ts:1178` reads `activeDome?.impactBandMidpoint` as `domeLossPerDay` and applies `floweringHeatFactor * (1 - domeLossPerDay)` at `:1427`, so the severity midpoint published by `get_extreme_outlook` now reaches crop stress. D-03 is resolved.
