# Stage 2 — Quality

Question: does `maltingBarleyQuality` compute the spec from real crop state, not a displayed label?

## What works

- **source-verified** `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1930`) validates finite non-negative protein/moisture/germination, then rejects for Fusarium/DON risk, protein outside `MALTING_PROTEIN_BAND_PCT`, moisture above 13.5%, or germination below 95%, and requires cumulative quality >= 0.75 (`:1952-1978`).
- **source-verified** It returns `accepted`, `grade: malting|feed`, a `valueFactor` (1 ± protein proximity, or 0.65-0.8 for feed) and a reason.
- **source-verified** Live callers: harvest completion (`crop-completion-harvest.ts:992`, which derives protein from the field's nitrogen program via `barleyProteinPctFromNitrogen` and germination from the seed lot) and `crop-quality.ts:2387`.
- **source-verified** The harvest path stamps `maltingGrade` on the lot and falls back to `feed`/0.7 when no protein spec exists (`crop-completion-harvest.ts:1000-1010`).

## What is missing for an agent

- **source-verified** `valueFactor` is applied to yield/quality but the *settlement* premium does not use it (stage 3), so the quality gradient inside the band is not paid.
- **source-verified** `MALTING_DON_REJECT_RISK_PCT` is a constant in crop-quality; the lot's DON risk is stamped by the head-blight block, so a caller cannot set it.

No caller-supplied spec found at harvest.
