# Stage 5 - Malting band: live callers of `maltingBarleyQuality` and whether the premium pays

## What the loop needs

A malting-qualifying band should pay more at settlement than feed, through a live caller, and the band should be the same 9-12.5% everywhere.

## Source trace

`src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` (lines 1892-1941): accepts only when protein is inside `MALTING_PROTEIN_BAND_PCT` (9-12.5), moisture <= 13.5, germination >= 95, quality >= 0.75 and no DON/fusarium rejection; `valueFactor` 0.95-1.08 accepted, 0.65-0.8 otherwise.

Live callers:

1. `src/farmbench/engine/crop-completion-harvest.ts:774` - sets the lot's malting grade and value factor (`maltingFactor` folded into `settledValueFactor` at line 1255; grade at 1338).
2. `src/farmbench/engine/crop-quality.ts:2338` via `cropQualityRefusal` - a malting-grade lot is re-checked at settlement; a failure caps it to feed (`zeroPayable: false`) and `src/farmbench/engine/market-sale-paths.ts:541` passes the lot protein into it.
3. `src/farmbench/engine/specialty-contracts.ts:483` - contract spec check.

Premium payment:

- `src/farmbench/tools/registry/logistics.ts:1817-1846` (`settle_elevator`): malting grade with specs met pays `contractPrice + MALTING_PREMIUM_CENTS_PER_BU` (150) via `maltingBarleySettlementCents`; feed pays `price - MALTING_FEED_DISCOUNT_CENTS_PER_BU` (40).
- `src/farmbench/tools/registry/markets-specialty.ts:1555` (`settle_specialty_contract`) pays the same helper.
- Plain `sell_spot` has no malting premium: `settledLotPriceCents` only applies the grade multiplier (`malting` = 0 haircut, `feed` = 0.12).

## What works

- The band is one constant, and the malting/feed distinction really changes grade, value and (on the elevator path) cash.

## What is broken or missing

- **The positive premium is outlet-specific (F-16-02).** A malting lot sold through `sell_spot`/`sell_direct` gets no premium over US No. 1, while the same lot at `settle_elevator` gets +150 c/bu. The agent's reward for hitting the band therefore depends on the sale route, not on quality.

## Fix

Move the malting premium into the shared `settledLotPriceCents` (as a grade-linked premium) or document that malting premium requires an elevator/specialty contract and surface that in observation.
