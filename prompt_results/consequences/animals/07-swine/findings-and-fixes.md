# Findings and fixes - swine

All findings **source-verified**; no runtime probe. Shared findings also in
`01-beef-cow-calf/findings-and-fixes.md`.

## Resolved since prior audit

- Dedicated pork carcass grade: **resolved**. `swineCarcassGrade`/`swineCarcassGradeForHerd`
  derive A/B/C/processing from persisted weight, condition, health and quarantine, and both
  processing outlets consume it.
- Manure handling wage for swine: **present** (the only species charged).
- Disposal compounding escalation: **still open** (SW-01).

## SW-01 (Medium) - Disposal compounding is one-shot per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`;
  caller `src/farmbench/engine/finance/lifecycle-night.ts`.
- **Fix / regressions**: see FB-05.

## SW-02 (Low) - Pen-cleaning overdue is feedlot-only

- **Where**: `src/farmbench/engine/care.ts#penCleaningDueDays`.
- **Evidence**: swine gets the daily manure handling wage but never the `pen_cleaning_due` care
  reason or species alert.
- **Fix**: remove the species guard or add a swine interval.

## SW-03 (Low) - No swine-specific animal fire consequence

- **Where**: shared herd-incident seam
  `src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents` only.
- **Fix**: wire barn/manure/feed fire events to swine herd and facility condition, or document the
  shared seam as the only path.
