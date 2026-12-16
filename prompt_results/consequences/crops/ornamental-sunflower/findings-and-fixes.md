# Findings and fixes — ornamental sunflower

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Missed cut season writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`.
- Consequence: a season with no cut leaves stand/history but no named marker and no successor fitness haircut, despite the prompt requiring unharvested status to persist.
- Exact fix: add `sunflower_flowers` to the marker table (or document the narrower intent).
- Negative regression: plant, never cut, roll over, replant → fitness `<1`.
- Positive regression: cut, roll over → fitness `1`.

## F2 (Medium) — No dedicated pollination-shortfall alert for the `fs25_boosted` effect

- Where: `sunflower_flowers.json#pollination_effect: fs25_boosted`; `pollinationSensitivity` (`src/farmbench/engine/bees.ts`); `pollinationPct` in `harvestExplainView` (`src/farmbench/engine/observe-views.ts`).
- Consequence: the boost is consumed by the bee path, but an unpaid/missing hive surfaces only as a lower `pollinationPct` figure, not an actionable alert naming `manage_bees`.
- Exact fix: emit a flowering-time alert when hive coverage is below the boosted target.
- Negative regression: no hive at bloom → alert present, lower realized bunches.
- Positive regression: hive present → no alert, higher bunches.

## F3 (Low) — Frost hardiness is provisional

- Where: `FROST_CROP_HARDINESS_C.sunflower_flowers = 2` (`src/farmbench/engine/weather.ts:77`), listed in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`src/farmbench/engine/water-rights.ts:1203-1205`).
- Status: disclosed as provisional; no calibrated threshold exists. No fix beyond a variety trial.
