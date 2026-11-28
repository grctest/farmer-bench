# Stage 2 — Freeze fraction: does `waterFreezeFraction` cut drinkable share?

Purpose: verify the freeze fraction is a real, seeded driver. **Verdict: working.**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock-reserves.ts:100-105` `waterFreezeFraction(tMinC, heated)` returns 0 when heated and a positive frozen share below freezing `[source-verified]`.
- `water-operations.ts:212-215` derives effective heating from `heatedTroughs` OR `waterQuality.heated` `[source-verified]`.
- `livestock-tick.ts:886` consumes the same fraction in settlement `[source-verified]`.

## What works

A hard freeze genuinely reduces the drinkable share for unheated herds and is deterministic for a fixed seed.

## What is broken or missing for an AI agent

None at the physics level. The caller's weather source (M4) and alerting (H2) are the weak links.

## How to fix

See `findings-and-fixes.md` M4, H2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
