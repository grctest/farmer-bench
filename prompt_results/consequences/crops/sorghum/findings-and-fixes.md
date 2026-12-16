# Findings and fixes — sorghum

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested sorghum writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, sorghum planting row with no yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for a sorghum/small-grain successor).
- Exact fix: add `sorghum` to the marker table (or document the narrower intent).
- Negative regression: plant sorghum, never harvest, roll over, plant sorghum or a small grain → fitness `<1`.
- Positive regression: harvest, roll over → fitness `1`.

## F2 (Low) — Drought hedge is a single overall band with no stage nuance

- Where: `WATER_STRESS_KY.sorghum = {overall:0.65}` (`src/farmbench/engine/yield.ts:211`); `waterStressStageFor` returns `'overall'` for every stage (`yield.ts:282`).
- Consequence: the explicit curve is consumed and correct, but boot/flowering sensitivity is not distinguished (unlike corn's VT_R1 1.5). This is a model simplification, not a bug.
- Exact fix: if stage nuance is desired, add a `boot/flowering` band and map stages; otherwise document the single-band intent.
- Negative regression: severe drought across boot and grain fill → identical Ky band both stages.
- Positive regression: corn under the same deficit loses a larger yield fraction (1.3 vs 0.65).
