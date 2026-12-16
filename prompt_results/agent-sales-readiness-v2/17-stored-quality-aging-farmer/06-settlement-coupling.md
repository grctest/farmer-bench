# Stage 6 — Settlement coupling

**Question:** does the elevator price use the regraded value, not the original
harvest grade?

## What the source shows

- `settle_elevator` (`tools/registry/logistics.ts`) derives the lot's effective
  grade through `effectiveGradeForLot`, which reads the persisted `lot.grade`
  (already regraded nightly) plus DON, moisture, bruise and refusals.
- The ticket's `gradeDiscountCents` comes from that grade via
  `gradeDiscountFromPriceCents`, and the net is posted.
- `sell_spot` prices through `spotQuoteForLot` → `settledLotPriceCents`, which
  also reads `effectiveGradeForLot`.
- No outlet accepts a caller grade: `IGNORED_SALE_PRICE_ARGS` covers price keys
  and the handlers ignore grade attestations.

## Verdict

**Works.** The aged grade, not the harvest label, prices the sale. No gap.

## Evidence

Source-verified: `engine/drying.ts#effectiveGradeForLot`,
`tools/registry/logistics.ts` (`settle_elevator`),
`engine/markets.ts#spotQuoteForLot`.
