# Stage 2 — Heat response

Purpose: check temperature is consequential, not cosmetic. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather` and `#Work windows`; `lat.md/environmental-systems.md#Worker safety`. [committed-artifact]

## Source verification

- `safety-system.ts:70-76` `HEAT_STRESS_TEMP_C = 32`, `heatInjuryFactor = 1 + max(0,tMax-32)*0.08`.
- `labor-system.ts:934-943` derives heat from `weatherForRunDay` and passes it to `rollInjury`.
- `labor-system.ts:218-228` multiplies `safetyIncidentRate(...) * heatFactor` by a seeded draw.

## Runtime probe

- heatInjuryFactor(32)=1, (33)=1.08, (35)=1.24, (38)=1.48. [runtime-probed]

## What works

Above-threshold heat raises the seeded injury rate on Night rolls and feeds comp claims; status reads a stale source (M1) but the actual settlement is live.

## What is broken or missing for an AI agent

Only the status-layer source divergence (M1); the hazard maths itself is correct.

## How to fix

Align status with the settlement weather authority (M1).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Heat maths is live (safety-system.ts#heatInjuryFactor); status/settlement weather source split (Medium) remains open.
