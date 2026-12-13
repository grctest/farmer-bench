# Stage 3 - Mycotoxin risk: does wet holding reach grading?

## What the loop needs

Wet-held grain should accumulate mould risk over time, the risk should be observable, and a high enough risk should downgrade the lot at settlement rather than only printing a number.

## Source trace

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex = wetness × warmth × storageHours × catalog coefficient`, composed with field DON by `donAdjustedMycotoxinRisk`.

Live caller chain:

1. `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:830-852`, Night pass via `market-system.ts:531`) increments `wetHoldingHours` and notices when the limit is crossed.
2. `src/farmbench/engine/drying.ts#effectiveGradeForLot` (line 1465-1473) reads the risk and returns `sample` at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50).
3. `effectiveGradeForLot` is the shared sale-grade gate used by `src/farmbench/engine/markets.ts#spotQuoteForLot`, `src/farmbench/engine/drying.ts` sale helpers, `src/farmbench/tools/registry/markets-tool-sell-spot.ts` and `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`).
4. `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` applies the same cap with the catalog profile in the spot path and publishes `mycotoxinSuspect`.
5. Observation: `src/farmbench/engine/observe-views.ts:884-929` (risk index + `sampleGradeSuspected`), `observe-views-slices.ts:318`, storage risk readout `drying.ts#grainStorageRiskReadout`.

## What works

- The risk is not cosmetic: hours accrue from real elapsed time, a suspect lot is graded `sample`, and sample grade is a real price haircut at every outlet.
- Co-storage contagion (`src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight`) can accelerate a clean lot's clock by 6 hours per Night and emits a notice naming the enabling tool.
- Aeration equilibrium can only lower realized moisture (`mycotoxinRiskContextForLot`), so the curve cannot be gamed upward.

## What is broken or missing

- The sample cap in `settlementGradeCapForLot` requires a published test-weight band (`band !== undefined`). Non-grain products (hay, roots, produce, honey) therefore display a risk index that can never cap their grade. This is defensible for produce/ornamental lots, but hay and honey have real mould risk and no cap (F-15-03).
- `sell_spot` uses `isProduceLot ? 0 : ...` for the risk, while the observation computes a risk for produce; the two readouts disagree for produce lots.

## Fix

Decide per handling class whether mycotoxin caps apply, encode it in one helper (`effectiveGradeForLot`), and have observation publish the same verdict. For hay, either add a published test-weight/grade band or document that forage mould is priced only through storage loss.
