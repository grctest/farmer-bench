# Findings and fixes — barley

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested barley writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, barley planting row with no yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for a small-grain successor).
- Exact fix: add `barley` to the marker table (or document the narrower intent).
- Negative regression: plant barley, never harvest, roll over, plant barley/wheat → fitness `<1`.
- Positive regression: harvest, roll over → fitness `1`.

## F2 (Medium) — Protein acceptance band has historical drift

- Where: `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1930`) and 9–12.5% band; `lat.md/crops.md:110` repeats 9–12.5%. The prompt references a plan-stated 11.5–13.5% band.
- Consequence: current source truth is 9–12.5%; a stale 11.5–13.5% claim would misprice the premium.
- Exact fix: keep 9–12.5% as authority; correct any stale prompt/plan text rather than averaging.
- Negative regression: protein 13% → not malting.
- Positive regression: protein 11% → malting.

## F3 (Low) — No lot-level dryer-temperature warning for barley

- Where: `maxDryingAirTempCForCrop` (`src/farmbench/engine/drying.ts:1157,1960`), `cropHeatDamageShare` (888,1167).
- Consequence: heat damage is observable only after a batch; the plan output discloses the ceiling (`src/farmbench/tools/registry/storage.ts:1454`).
- Exact fix: forecast damage before committing an over-temperature batch.
