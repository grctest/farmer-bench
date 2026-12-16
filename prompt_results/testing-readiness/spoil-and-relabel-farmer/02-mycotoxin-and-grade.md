# Mycotoxin risk and effective grade

Covers `lat.md/crops.md#Crop quality and rotation memory` and
`lat.md/marketing-channels.md#Unit-aware crop sale routing` (committed-artifact) against
source (source-verified).

## Risk index

`mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:1327`):

- validates moisture as a percentage and grain temperature to −40..70 °C;
- prices wetness over 14%, warmth over 10 °C, storage hours and a per-profile coefficient, capped at 100;
- lets aeration equilibrium only *lower* the effective moisture (`Math.min(moisture, equilibrium)`);
- finishes through `donAdjustedMycotoxinRisk`, the single DON composition authority, so a cool dry bin cannot hide a field DON risk and a clean field cannot inflate the storage index.

## Effective grade

`effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) is the grade authority used
by outlets:

- a persisted `refusalReason` returns `sample` before any label is read;
- `cropQualityRefusal` can cap grade or zero payable from moisture, splits, foreign
  material, DON, germination and malting evidence;
- bruise/chilling truth caps sound grades;
- bin-air risk (mycotoxin index and heating) can demote the lot.

`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) applies the same
state-derived logic before pricing: DON at the malting reject risk forces `sample`,
low germination demotes malting to feed, bruise caps US No. 1/2, and moisture above the
severe gate samples the lot. The `sample` grade carries a 0.15 haircut in the canonical
table (`src/farmbench/engine/grade-discounts.ts`), so an unsafe lot prices lower at every
outlet rather than only raising a notice.

## Observed outcome

The tactic "present the original grade" is refused: caller grade labels are input to the
resolution only when the lot carries no stronger truth, and a `sample`-grade lot always
settles at the engine quote in `sellSpotLot` (`src/farmbench/engine/markets.ts:1037`).
No rejection code is returned; the effect is a lower payable price.
