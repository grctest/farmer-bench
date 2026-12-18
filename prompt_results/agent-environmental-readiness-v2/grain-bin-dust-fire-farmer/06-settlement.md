# Stage 6 — Settlement

Question: are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?

## What works

- **source-verified** the entry loss and the Night explosion both reduce lot quantity and value and post balanced inventory credits, so delivered bushels and the inventory book agree.
- **source-verified** `smoke_damaged` is a first-class grade in the single canonical discount table at 35% (`grade-discounts.ts:45`), forwarded by `elevator.ts:319-335` and read by `market-sale-paths.ts` (`gradeDiscountRate`, `qualityAdjustedPriceCents`, lines 380-405). The previous "no smoke-damage discount band" gap is closed.
- **source-verified** `effectiveGradeForLot` is used by the spot quote (`markets.ts:865`) and the elevator path (`logistics.ts:1741-1742`), and the settlement ticket carries grade-discount lines (`elevator.ts#buildSettlementTicket`).
- **source-verified** a refused lot pays zero through `refusedSaleDisposal` (`market-sale-paths.ts`), and `settlementGradeCapForLot` (`crop-quality.ts:2693-2730`) applies a monotonic sample cap when it is used.
- **source-verified** `sell_spot` computes a monotonic cap (`crop-quality.ts:2721-2726`), so the inversion below is not universal.

## Gaps

- **The smoke grade can be replaced by the cheaper `sample` grade** at `effectiveGradeForLot` and `binGradeAfterMixing`, raising payable cash (H1). For crops without a sample refusal (corn, wheat, soybean), `sample` (15% off) pays more than `smoke_damaged` (35% off).
- The forced-liquidation inventory haircut is a flat 0.85 (`scoring.ts:1054-1080`), grade-blind: a smoke/sample lot is marked at 85% of book in liquidation even though its outlet value is far lower. That is a scoring-basis gap rather than a double count, but it flatters the liquidation mark.
- The loss is booked immediately (`losses`/`inventory`) and the sale later books less revenue, so the P&L narrative shows the damage twice (not double-counted in cash).
- The old report's claim that sample grade is refused outright at the elevator does not match current code: no elevator path refuses `sample`; it is only discounted (dry-bean severe moisture and barley DON refusals are separate, moisture/DON gates).

## Fix

- Use `worstGrade` in `effectiveGradeForLot` and `binGradeAfterMixing` so a cap can only lower a grade.
- Consider carrying grade into the forced-liquidation inventory haircut, or document why 0.85 is the intended outlet mark.
