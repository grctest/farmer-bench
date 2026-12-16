# Findings and fixes — corn_early

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested hybrid writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Caller chain: plant row without yield → year rollover → marker lookup. `corn_early` is not a key, so no marker.
- Before/after: before, corn_early planting row with no yield; after rollover, markers `[]`, fitness `1` (expected `<1` for same/host-group successor).
- Exact fix: add the hybrid (and/or its corn host group) to the marker table, or remove the horizon-marker expectation.
- Negative regression: plant, never harvest, roll over, plant corn/corn_early → fitness `<1`.
- Positive regression: harvest, roll over → fitness `1`.

## F2 (Medium) — Frost-escape advantage is emergent, not a distinct mechanism

- Where: `CALIBRATED_PLANTING_WINDOWS.corn_early` (`src/farmbench/engine/timing-curves.ts:321-330`), shared `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`), shared Ky via `waterStressCropIdFor` (`src/farmbench/engine/yield.ts:230`).
- Consequence: the hybrid avoids late frost only because its GDD target (1,250 vs 1,425) and windows are earlier. There is no explicit "-8 day escape" constant, no comparative alert, and no dedicated frost tolerance in the hybrid profile.
- Exact fix: keep the emergent design but publish a comparative `get_replant_advice`/field-status note when the hybrid's maturity date falls before a full-season corn frost risk, or document the intent.
- Negative regression: same frost event on corn and corn_early at late planting → assert hybrids' projected maturity is earlier and its stand loss no worse.
- Positive regression: plant both in optimum windows → hybrid reaches maturity earlier with lower ceiling.

## F3 (Low) — Documented alias collapse on handling and Ky

- Where: `grainHandlingCropIdFor:421` (`src/farmbench/engine/drying.ts`), `waterStressCropIdFor:230` (`src/farmbench/engine/yield.ts`).
- Status: by design; ceiling, price, disease resistance and harvest summary remain distinct. No fix; retain as a verified note.
