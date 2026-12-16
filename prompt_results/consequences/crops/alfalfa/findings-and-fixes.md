# Findings and fixes — alfalfa

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested alfalfa writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, an alfalfa year with no cut yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for an alfalfa successor).
- Exact fix: add `alfalfa` to the marker table (or document the narrower intent).
- Negative regression: seed alfalfa, never cut, roll over, plant alfalfa → fitness `<1`.
- Positive regression: cut or lawfully terminate, roll over → fitness `1`.

## F2 (Medium) — Stand-age decay is priced into NAV but the cut windows have no deadline alerts

- Where: `alfalfaStandAgeFactor` (`src/farmbench/engine/crop-quality.ts:595`), `perennialStandValueCents` (`src/farmbench/engine/crop-valuation.ts:70`), cutting months `alfalfa.json#harvest.months`.
- Consequence: an agent sees stand value in NAV and stage in field status but no alert names the next cut window/deadline.
- Exact fix: publish a per-cut deadline alert with a cutting work order as `enablingTool`.
- Negative regression: window closes with no cut → alert fired before the loss.
- Positive regression: cut on time → no alert.

## F3 (Low) — Catalog price vs source stand-age value drift

- Where: `alfalfa.json#base_price` 15,000¢/t; `alfalfaStandAgeFactor` and `perennialStandValueCents`.
- Status: no numeric contradiction found in this read; the prompt warns to report drift. No fix.
