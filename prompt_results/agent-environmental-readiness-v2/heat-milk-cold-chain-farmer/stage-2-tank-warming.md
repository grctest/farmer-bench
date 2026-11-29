# Stage 2 — Tank warming

Purpose: verify `dairyTankTick` and ambient wiring actually raise temperature. **Verdict: working**

## Design intent

`lat.md/livestock.md#Dairy and processing`:65; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `dairy-operations.ts:343-361` `dairyTankTick` warms toward ambient under failure `[source-verified]`.
- `livestock-tick.ts:1179-1189` passes `ambientC: runWx.tMaxC` `[source-verified]`.

## What works

The cold-chain break is a real, weather-driven state mutation.

## What is broken or missing for an AI agent

The failure event persists after recovery actions (F1), so warming can return.

## How to fix

See F1.

## Evidence

All `[source-verified]`.
