# Stage 1 — Orientation

Question: do status tools expose seeded cuts, windrow moisture, storage lots/capacity and the feed budget before a cut is chosen?

## Design intent

`lat.md/crops.md#Forage enterprise` and `lat.md/weather.md#Forecasts` define what the agent can see before choosing a cut window.

## What works (source-verified)

- `tools/registry-work-order-forage.ts#forageToolEntries` exposes `manage_forage` status with per-field `moisturePct`, cut bands, cure advice, per-lot storage and `combustionRiskPct` (`:140-165`). `forage.ts#forageAlerts:1126` surfaces moisture/combustion warnings, and `FORAGE_STORAGE`/capacity (`forage-constants.ts:7,22`) are published.

## What is broken / missing for an AI agent

- Status shows `combustionRiskPct` but not the expected nightly loss (finding 5), so the agent cannot price holding a wet bale.
- The status bands are derived from `isForageCropId` (`registry-work-order-forage.ts:56`), so stands in `FORAGE_COMPATIBLE_STANDS` but not `FORAGE_CROPS` never appear (finding 1).

## How to fix

Add `expectedNightlyCombustionLossKg` to status and widen the exposed crop-id validation.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: seeded cuts, windrow moisture, storage lots/capacity and feed budget are exposed; combustion risk detail is thin (Low). Open lens-level caveats: Low Combustion risk opaque in status (see findings-and-fixes.md).
