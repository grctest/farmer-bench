# Stage 2 — Quality

The quality used for pricing must come from real crop state, not a displayed label or caller declaration. Current source computes it at harvest from persisted nitrogen/timing and quality, and settlement re-checks the harvested grade.

## What works

- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:665-703`) validates inputs, computes acceptance from protein ∈ [9,12.5], moisture ≤ 13.5, germination ≥ 95 and `cumulativeQuality >= 0.75` (`:680-699`), and returns `grade: 'malting' | 'feed'` plus a `valueFactor` of 0.95–1.08 in spec or 0.65–0.8 out of spec (`:696-702`). [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]
- It has a live production caller: `src/farmbench/engine/crop-completion.ts:945` calls it with `proteinPct` derived from field nitrogen state, harvest moisture and germination, and `stand.cumulativeQuality`; the result sets `maltingFactor` and `maltingGrade` (`:949-950`). A lot with no protein spec falls back to `maltingFactor = 0.7`, `maltingGrade = 'feed'` (`:953-956`).
- The specialty settlement re-checks the persisted result: `harvestedGrade = lot.grade` and `specsMet = claim.specsMet === true && harvestedGrade === 'malting' && qualityMet && (!usesPersistedGates || passedSpec)` (`src/farmbench/tools/registry/markets-specialty.ts:1153-1166`). A low-quality lot graded `feed` cannot be re-labelled malting by a caller. This closes v1's grade-bypass finding.
- `valueCentsPerUnit`/`settledValueFactor` from harvest feed `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:149-152,164-185`), so the quality factor can realize a premium price.

## What is broken or missing for an AI agent

- `get_field_status` does not expose the predicted protein/acceptance (stage 1), so the agent can only verify quality after harvest; nitrogen management is a blind loop.
- The settlement's `qualityMet` check uses `report.cumulativeDailyQuality >= 0.75` directly (`markets-specialty.ts:1155-1159`) rather than calling `maltingBarleyQuality`, duplicating the threshold in two files (`crop-quality.ts:691` vs `markets-specialty.ts:1156`). A future threshold change in the engine helper would not update settlement.
- `contaminationDowngrade` can suffix the grade with `_downgraded` (`src/farmbench/engine/specialty-contracts.ts:181-186`), which then fails the `harvestedGrade === 'malting'` equality check even for genuinely in-spec grain; the result reports the downgrade but the agent cannot request a regrade.

## How to fix

1. Publish predicted quality in field/lot reads (stage 1).
2. Have settlement call `maltingBarleyQuality` with the persisted report/quality instead of duplicating the threshold, or export a shared `MALTING_MIN_QUALITY` constant.
3. Give a downgraded lot a documented remediation tool or a distinct code explaining the feed fallback. [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]

## Evidence

`crop-quality.ts:665-703`; `crop-completion.ts:945-956`; `markets-specialty.ts:1132-1166`; `market-sale-paths.ts:149-152,164-185`; `specialty-contracts.ts:181-186`; `tests/unit/engine/planting-establishment.test.ts:607-664`. Source-verified; probe unavailable.
