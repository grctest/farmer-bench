# Stage 5 — Heat carry

Purpose: check the seam is not observation-only at harvest. **Verdict: working**

## Design intent

`lat.md/crops.md#Crop development` (warm degree-hours and crop quality). [committed-artifact]

## Source verification

- `greenhouse-climate.ts:246-270` `greenhouseSettlementDiseaseFactor` composes outside mean temperature, heat-mode load and `degreeHours / DEGREE_HOUR_PRESSURE_SCALE`.
- `agronomy.ts:1154-1160` multiplies the factor into crop quality at settlement.
- `greenhouse-climate.ts:313-387` credits `Math.max(0, inside - 10)` degree-hours per night.

## Runtime probe

- Day 10 heat seam (setpoint 24, degreeHours 600): settlement factor 1.539 vs humidity-only 1.289. [runtime-probed]

## What works

A cold heating night has a bounded, real quality consequence; only engine-owned persisted climate state feeds settlement, so forged mode/humidity arguments are ignored.

## What is broken or missing for an AI agent

Status does not publish the settlement factor that deterministically sets quality (L4).

## How to fix

Expose both factors in status (L4).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Warm degree-hours reach crop quality via solarGddModifier (:1061); no paired lens (Medium) remains open.
