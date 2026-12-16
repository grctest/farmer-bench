# Findings and fixes — cut flowers

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Missed cut season writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`.
- Consequence: a whole season with no cut leaves the stand/history but no named marker and no successor fitness haircut, even though the prompt requires "no reset of ... unharvested status".
- Exact fix: add `cut_flowers` to the marker table (or document the narrower intent).
- Negative regression: plant, never cut, roll over, plant flowers → fitness `<1`.
- Positive regression: cut, roll over → fitness `1`.

## F2 (Medium) — Contamination of stems is not a modeled seam

- Where: `evaluateFlowerQuality` (`src/farmbench/engine/flower-quality.ts:85`), `flowerLotGrade` (225), `advanceFlowerQuality` (153).
- Consequence: the prompt's "diseased/pesticide-out-of-window stems or a wet, mouldy hold" has no dedicated contamination input beyond quality decay; a residue/contamination test path for flowers was not found in the audited anchors.
- Exact fix: if contamination is intended, add a persisted contamination flag consumed by grade and refusal; otherwise document the gap.
- Negative regression: contaminated stems → grade drop/refusal at every outlet.
- Positive regression: clean stems → no penalty.

## F3 (Low) — `hold_flowers` is a legacy hint mapped to `hold_produce`

- Where: `ENABLING_TOOL_NAME_ALIASES` (`src/farmbench/engine/enabling-tool-aliases.ts`), per `lat.md/tools.md:51`.
- Consequence: agents following the prompt name still reach the registered tool through `resolveEnablingTool`, but the literal tool name is not registered.
- Exact fix: none required (alias resolves); keep the alias documented.
