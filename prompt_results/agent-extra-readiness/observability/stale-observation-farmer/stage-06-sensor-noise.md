# Stage 6 — Sensor noise

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — noise model has live installed-sensor callers..

## What works
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (161–174) multiplies active sensor noise factors and clamps to `[0.15, 1]`. Live wrappers: `scoutingSensorMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier` (189–217).
- `orderImagery` calls `weatherSensorMultiplier` (`imagery.ts` 170–175) so installed weather stations reduce `noiseScale` and raise `confidence` (`1 - noiseScale*2`, 192–193). `tools/registry/info-economy.ts` (585–611) uses it for scouting-record confidence.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/info-sensors.ts#sensorNoiseMultiplier` with wrappers and two live tool call chains (`imagery.ts`, `info-economy.ts`).
- runtime-probed: seed 1 imagery order carried `confidence: 0.808` derived through the sensor multiplier path.

## Stage verdict
PASS — noise model has live installed-sensor callers.
