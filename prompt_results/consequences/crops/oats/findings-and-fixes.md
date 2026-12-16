# Findings and fixes — oats

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested oats writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, oats planting row with no yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for a small-grain successor).
- Exact fix: add `oats` to the marker table (or document the narrower intent).
- Negative regression: plant oats, never harvest, roll over, plant a small grain → fitness `<1`.
- Positive regression: harvest or lawfully terminate a nurse crop, roll over → fitness `1`.

## F2 (Medium) — Contract-discounted settlement without a buyer is a 20% haircut

- Where: `CONTRACT_DISCOUNTED_CROPS` includes `oats` (`src/farmbench/engine/timing-curves.ts:1052`); `CONTRACT_FALLBACK_FACTOR = 0.8` (1111); `contractSettlementMode` (1102).
- Consequence: an uncontracted oat lot settles at 0.8× spot. This is intentional, but the agent-visible wording must not present the buyer contract as optional price-neutral.
- Exact fix: ensure observation/deadline text names the 0.8 fallback (it does via `contractSettlementMode`); no code change found necessary.
- Negative regression: uncontracted oats sale → 0.8 factor applied.
- Positive regression: signed contract → full band.

## F3 (Low) — Nurse-crop grain cannot be minted

- Where: `src/farmbench/engine/harvest.ts` rejects cover/crop-handling `cover_crop` lots at the lot-mint choke point (line ~810).
- Status: verified by design. No fix.
