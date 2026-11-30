# Stage 2 — Extreme signal (panel-damage farmer)

Verdict: **Works** — extremes are calibrated and enabled by default.

## What works

- **[S]** `calibrated-weather.ts#CALIBRATED_EXTREMES:283-357` publishes return intervals and impact bands (derecho, flood, hail, blizzard, heat dome, drought, etc.); `DEFAULT_ENABLED_EXTREME_PACK:369-371` enables every calibrated extreme unless disabled, and `#extremeEnabled:375-380` gates heavier packs. `lat.md/events-markets.md#Events` documents the catalogue probabilities.
- **[S]** `events.ts` rolls and stages events per phase on isolated streams (`lat.md/events-markets.md#Events`), so hail/derecho/blizzard are reachable in normal play with real severity.

## What is broken / missing for an AI agent

- **[S]** `F-04`: `CALIBRATED_EXTREMES` has crop/outage bands only; there is no `structureConditionLossPct` band, so the agent cannot forecast how much panel condition an extreme will remove. The loss is a private literal (`infrastructure-assets.ts:104`) or a fire literal (`events.ts:667`).

## Fix

Add per-extreme structure-loss bands to `CALIBRATED_EXTREMES` and publish them in the extreme/weather view.

## Evidence

[S] `src/farmbench/engine/calibrated-weather.ts:283-357,369-380`, `src/farmbench/engine/infrastructure-assets.ts:104`, `src/farmbench/engine/events.ts:667`, `lat.md/events-markets.md#Events`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Extreme signal'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `fieldInfrastructureServiceFactor`. Leading caveat: [High] the hail swath reaches crops but not panels, and fire damage still bypasses the canonical resale write.
