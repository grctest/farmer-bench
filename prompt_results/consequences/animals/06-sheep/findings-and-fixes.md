# Findings and fixes - sheep

All findings **source-verified**; no runtime probe. Shared findings also in
`01-beef-cow-calf/findings-and-fixes.md`.

## Resolved since prior audit

- Wool clip single authority and grading: **resolved**.
  `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip` guards the year and `WOOL-<year>-<herd>`
  lot id; `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` pays
  `min(health, fleece)`.
- Copper toxicity chain: **resolved**. Dose stamps, attribution cap with disclosure, withdrawal
  treatment and sale block are live.
- Manure handling wage for sheep: **still open** (SH-02).
- Disposal compounding escalation: **still open** (SH-03).

## SH-01 (Medium) - Scored lameness never reaches the sheep cull class

- **Where**: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` accepts
  `opts?.lamenessScore` and marks `lame_ewe` when the score is >= 2; the lameness authority is
  `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd`.
- **Evidence**: every caller - `src/farmbench/engine/livestock-processing.ts#sheepCarcassGradeForHerd`,
  `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`,
  `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/registry/markets.ts` - calls
  `cullClassForHerd(herd)` with no options. The scored-lameness branch is dead in practice even
  though the husbandry layer computes the score.
- **Persisted before/after**: no mutation; cull quote and carcass grade differ.
- **Ledger/NAV effect**: a lame ewe quotes at prime cull value, overstating NAV.
- **Fix**: pass `{ lamenessScore: lamenessScoreForHerd(...) }` from the cull/sale read and
  processing paths, or derive the score inside `cullClassForHerd` from persisted herd state.
- **Positive regression**: sound ewe -> `prime`. **Negative**: ewe with score 2 -> `lame_ewe` and a
  lower quote.

## SH-02 (Medium) - Manure handling wage is not posted for sheep

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night swine-only block.
- **Fix / regressions**: see FB-02.

## SH-03 (Medium) - Disposal compounding is one-shot per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`.
- **Fix / regressions**: see FB-05.

## SH-04 (Low) - Pen-cleaning overdue is feedlot-only

- **Where**: `src/farmbench/engine/care.ts#penCleaningDueDays`.
- **Fix**: remove the species guard.
