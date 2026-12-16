# Findings and fixes — soybean

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested soybean writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Caller chain: plant without harvest → year rollover → marker lookup → no marker.
- Before/after: before, soybean planting row with no yield; after rollover, markers `[]` and fitness `1` (expected `<1` for a soybean/corn successor).
- Exact fix: add `soybean` to the marker table (or document the narrower intent and drop the expectation).
- Negative regression: plant soybean, never harvest, roll over, plant corn/soybean → fitness `<1` and a marker.
- Positive regression: harvest, roll over → fitness `1`.

## F2 (Medium) — Pollination is `light` and only consumed through the bee path

- Where: `soybean.json#pollination_effect: light`; `pollinationSensitivity` (`src/farmbench/engine/bees.ts`), `pollinationFactor` (live path per `src/farmbench/engine/timing-curves.ts` advisory notes), `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts`).
- Consequence: the light effect is small; no dedicated soybean pollination alert was found beyond generic `pollinationPct` in field status.
- Exact fix: if a pollination shortfall is meant to warn, publish an alert naming `manage_bees`; otherwise document the light effect as observational only.
- Negative regression: no hives at flowering → `pollinationPct` below 1 and lower realized yield.
- Positive regression: hives present → higher `pollinationPct` at real hive cost.

## F3 (Low) — Shatter and EMC rules are calibrated constants outside the catalog

- Where: `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`, `#soybeanEmcMoisturePct`.
- Status: source-verified calibration hooks; no drift found against `soybean.json` handling values. No fix.
