# Stage 1 — Orientation

Purpose: check the agent can see freeze days, drinkable share and reserve cover before loss. **Verdict: partial**

## Design intent

`lat.md/land-water.md#Water operations`:87; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `foundation.ts:315` reports `frozenFraction: waterFreezeFraction(tMinC)` (no heating input) `[source-verified]`.
- `foundation.ts:456-471` publishes drinkable share from `herd.waterQuality.frozenFraction` `[source-verified]`.
- `observe-views.ts` publishes water/freeze blocks into `buildObservation` `[source-verified]`.

## What works

`waterFreezeFraction`, `reserveQualityReport` and drinkable-share fields are present and seeded.

## What is broken or missing for an AI agent

The tool-side frozen fraction ignores heating and the check tool uses raw weather, so orientation can disagree with settlement.

## How to fix

See M3 and M4 in `findings-and-fixes.md`.

## Evidence

All `[source-verified]`; freeze values `[runtime-probed]`.

## Renewal (current source)

Stage is partial: `foundation.ts:456-471` publishes drinkable share and `buildObservation` carries water/freeze blocks, but `foundation.ts:315` still computes `waterFreezeFraction(tMinC)` without heating and the check tool uses raw weather (F3/F4).
