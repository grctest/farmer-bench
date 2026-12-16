# Findings and fixes — winter wheat

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (Medium) — Default 365-day horizon cannot reach the harvest

- Where: `HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730` (`src/farmbench/engine/run-config.ts:96-98`); `harvestHorizonDaysForCrop` (`src/farmbench/tools/registry-work-order-harvest.ts:195-199`); the planting-tool warning `horizonDays > 365` (`src/farmbench/tools/registry-work-order-planting.ts:2219-2227`).
- Consequence: in a 365-day run winter wheat never monetizes (`year_offset = 1`); this is disclosed, not hidden, and the system supports 730-day runs.
- Exact fix: none required if disclosure is the design; otherwise make the default horizon crop-aware or block booking beyond the run horizon with a clear code.
- Negative regression: 365-day run, plant winter wheat → assert no harvest is reachable and the warning is present.
- Positive regression: 730-day run → harvest completes near run days 551–566 and settles once.

## F2 (High) — Unharvested winter wheat writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, a wheat planting row with no yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for a small-grain successor).
- Exact fix: add `winter_wheat` to the marker table (or document the narrower intent).
- Negative regression: plant, never harvest, roll over, plant a small grain → fitness `<1`.
- Positive regression: harvest, roll over → fitness `1`.

## F3 (Low) — Straw is a byproduct lot with a once-key, but no refusal path of its own

- Where: `src/farmbench/engine/crop-completion-harvest.ts:574-585`; `strawIncomeOnceKey` (`src/farmbench/engine/market-sale-paths.ts:249`).
- Status: no double-count was found. The straw lot is priced through the same market truth. No fix.
