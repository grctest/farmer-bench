# Stage 2 — Freeze fraction

Purpose: verify the freeze fraction genuinely cuts drinkable share. **Verdict: working**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock-reserves.ts:100-110` `waterFreezeFraction(tMinC, heated)` `[source-verified]`.
- `livestock-tick.ts:287,879` consumes the fraction in settlement `[source-verified]`.
- `grazing.ts:408` `paddockWaterShare` applies `1 - freeze*0.9` `[source-verified]`.

## Runtime probe

- `waterFreezeFraction(-1/-5/-15/10) = 0.35/0.75/1/0`; heated -> 0 `[runtime-probed]`.
- `paddockWaterShare({tMinC:-15,waterHeated:false}) = 0.1`; heated = 1 `[runtime-probed]`.

## What works

A hard freeze reduces drinkable share and is deterministic for a fixed seed.

## What is broken or missing for an AI agent

None at the physics level; the caller's weather source (M4) and alerting (H2) are the weak links.

## How to fix

See M4, H2.

## Evidence

`[source-verified]` + `[runtime-probed]`.

## Renewal (current source)

Stage is fully functional: `waterFreezeFraction` (`livestock-reserves.ts:100-110`) is deterministic and heated-aware, consumed by settlement (`livestock-tick.ts:287,879`), and `paddockWaterShare` (`grazing.ts:408`) applies the freeze factor. No current-source finding at the physics level.
