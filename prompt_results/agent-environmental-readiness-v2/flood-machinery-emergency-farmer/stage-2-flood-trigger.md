# Stage 2 — Flood trigger (flood-emergency farmer)

Verdict: **Works** — flood-producing rain is calibrated and reachable.

## What works

- **[S]** `calibrated-weather.ts#CALIBRATED_EXTREMES:283-357` includes major-flood return bands; `events.json` publishes `flood` at 0.08 annual probability (documented in `lat.md/weather.md#Seed and rate authority`).
- **[S]** `events-breadth.ts#EVENT_MAGNITUDES:15` publishes a flood band (0.65–1.25) and `eventMagnitude` maps severity into it.
- **[S]** `events.ts:833-856` detects an active flood plus an open incident each night and calls `applyFloodAssetExposure` with real severity.

## What is broken / missing for an AI agent

- **[S]** `F-05`: the actual damage severity passed at `events.ts:850` is `eventSeverityMagnitude(activeFlood)`, not the published `eventMagnitude`, so the calibrated band is not the value that reaches assets.

## Fix

Use `eventMagnitude(activeFlood)` for damage severity and publish it in the incident view.

## Evidence

[S] `src/farmbench/engine/calibrated-weather.ts:283-357`, `src/farmbench/engine/events-breadth.ts:15,57`, `src/farmbench/engine/events.ts:833-856`, `src/farmbench/catalog/data/events/events.json`, `lat.md/weather.md#Seed and rate authority`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Flood trigger'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `compoundLossFactor`, `REPLANT_SEED_UNITS`. Leading caveat: [High] the 1-day condition proxy lens, one-shot incident loss and one-night flood protection remain.
