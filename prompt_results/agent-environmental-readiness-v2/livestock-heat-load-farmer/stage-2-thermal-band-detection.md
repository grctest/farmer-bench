# Stage 2 — Thermal band detection

**Verdict: Bands exist; thresholds are unsynchronised literals.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth` expects `thermalBandsForDay` and `heatIntakeFactor` to define when tMax crosses into heat stress.

## What works

- [source-verified] `thermalBandsForDay` and `heatIntakeFactor` (`livestock-ration.ts:787-844`) define a heat intake slide from 32 °C (0.95) to 38 °C (0.7); `livestock-depth.ts#HEAT_DANGER_THI = 80` publishes a danger index (documented in `lat.md/nutrient-herd-detail.md#Body condition and hazards`).

## What is broken or missing for the agent

- [source-verified] 32 °C intake onset (`livestock-ration.ts:812,876,920`), 35 °C health band (`:917`), 27 °C fertility threshold (`:769`) and THI danger in `livestock-depth.ts` are independent literals with no shared table (L6).

## How to fix

- Publish a single `HEAT_BANDS` table in `livestock-ration.ts` and derive THI helpers from it.

## Renewal (current source)

Stage is functional: `thermalBandsForDay`/`heatIntakeFactor` (`livestock-ration.ts:787-844`) and `HEAT_DANGER_THI` (`livestock-depth.ts`) define real stress onset. The only residual is that intake/health/fertility thresholds remain independent literals (F4).
