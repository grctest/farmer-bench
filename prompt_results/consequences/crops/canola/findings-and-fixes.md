# Findings and fixes — canola

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested canola writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, canola planting row with no yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for a canola successor within the 2-year interval).
- Exact fix: add `canola` to the marker table (or document the narrower intent).
- Negative regression: plant canola, never harvest, roll over, plant canola → fitness `<1`.
- Positive regression: harvest, roll over → fitness `1`.

## F2 (Medium) — No canola-specific legume-credit regression guard

- Where: `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`); `legumeNCreditForCrop` (`src/farmbench/engine/crop-zones.ts:1505`).
- Consequence: the negative claim holds in current source, but nothing prevents a future broad "oilseed" or "legume predecessor" rule from leaking the credit; the prompt asks for it to be a High finding if it ever matches by category.
- Exact fix: add a unit regression asserting canola after soybean/alfalfa/cover_mix receives no +2% and no N credit.
- Negative regression: soybean → canola: rotation factor shows no legume bonus.
- Positive regression: soybean → corn: +2% plus 40 lb N credit.

## F3 (Low) — Pollination boost has no dedicated shortfall alert

- Where: `fs25_boosted` in `canola.json`; `pollinationSensitivity` (`src/farmbench/engine/bees.ts`).
- Exact fix: emit an actionable flowering-time pollination alert naming `manage_bees` when hive coverage is missing.
